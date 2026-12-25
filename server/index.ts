import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { z } from 'zod';
import { initSchema, queryAll, queryOne, execute, dbDriver } from './db';
import { seedDatabase } from './seed';
import { discoverForShopper, generateSellerInsights } from './aiEngine';
import { createPaymentOrder, verifyRazorpaySignature } from './services/payments';
import { checkServiceability, trackShipment } from './services/shipping';

const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || 'mere_indie_marketplace_dev_secret_2026';

const app = express();
app.use(cors());
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: '2mb' }));

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

// Uploads directory & Multer config
const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, `mere_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed.'));
    }
  },
});

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'shopper' | 'seller' | 'admin';
}

interface AuthedRequest extends Request {
  user?: AuthUser;
}

function signToken(user: AuthUser) {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser;
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
}

function requireRole(...roles: Array<'shopper' | 'seller' | 'admin'>) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action' });
      return;
    }
    next();
  };
}

function parseBrand(row: any) {
  if (!row) return null;
  return {
    ...row,
    story_chapters: JSON.parse(row.story_chapters || '[]'),
    aesthetic_tags: JSON.parse(row.aesthetic_tags || '[]'),
    values_badges: JSON.parse(row.values_badges || '[]'),
    is_rising: Boolean(row.is_rising),
    is_hidden_gem: Boolean(row.is_hidden_gem),
    is_new_noticed: Boolean(row.is_new_noticed),
  };
}

function parseProduct(row: any) {
  if (!row) return null;
  return {
    ...row,
    variants: JSON.parse(row.variants || '[]'),
    craft_tags: JSON.parse(row.craft_tags || '[]'),
    personality_tags: JSON.parse(row.personality_tags || '[]'),
    interest_tags: JSON.parse(row.interest_tags || '[]'),
    occasion_tags: JSON.parse(row.occasion_tags || '[]'),
    art_theme: JSON.parse(row.art_theme || '{}'),
    aesthetic_tags: row.aesthetic_tags ? JSON.parse(row.aesthetic_tags) : undefined,
    values_badges: row.values_badges ? JSON.parse(row.values_badges) : undefined,
    is_featured: Boolean(row.is_featured),
    is_launch_drop: Boolean(row.is_launch_drop),
    is_weekly_drop: Boolean(row.is_weekly_drop),
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, platform: 'MERÉ', dbDriver, timestamp: new Date().toISOString() });
});

// ---------------- UPLOAD ----------------
app.post('/api/upload', requireAuth, upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file provided' });
    return;
  }
  res.status(201).json({ imageUrl: `/uploads/${req.file.filename}` });
});

// ---------------- AUTH (ZOD VALIDATED, NO DEMO BACKDOOR) ----------------
const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['shopper', 'seller']).default('shopper'),
  city: z.string().min(2).max(60).default('Bengaluru'),
});

app.post('/api/auth/register', authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration input' });
    return;
  }
  const { name, email, password, role, city } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await queryOne('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const id = `usr_${crypto.randomBytes(5).toString('hex')}`;
  const hash = bcrypt.hashSync(password, 12);
  await execute(
    'INSERT INTO users (id, name, email, password_hash, role, city, interests, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, name.trim(), normalizedEmail, hash, role, city.trim(), '[]', new Date().toISOString()]
  );

  const userPayload: AuthUser = { id, email: normalizedEmail, name: name.trim(), role };
  res.status(201).json({ token: signToken(userPayload), user: { ...userPayload, city: city.trim() } });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }
  const user = await queryOne<any>('SELECT * FROM users WHERE email = ?', [parsed.data.email.toLowerCase().trim()]);
  if (!user || !bcrypt.compareSync(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const payload: AuthUser = { id: user.id, email: user.email, name: user.name, role: user.role };
  res.json({ token: signToken(payload), user: { ...payload, city: user.city } });
});

app.get('/api/auth/me', requireAuth, async (req: AuthedRequest, res) => {
  const user = await queryOne<any>('SELECT id, name, email, role, city, interests FROM users WHERE id = ?', [req.user!.id]);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ ...user, interests: JSON.parse(user.interests || '[]') });
});

// ---------------- DISCOVERY, GRAPH & COMMUNITY COLLECTIONS ----------------
app.get('/api/discover', optionalAuth, async (req: AuthedRequest, res) => {
  const aesthetic = String(req.query.aesthetic || '').trim();
  const category = String(req.query.category || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();

  const brandRows = await queryAll<any>(
    "SELECT * FROM brands WHERE verification_status = 'verified' ORDER BY discovery_views DESC"
  );
  let brands = brandRows.map(parseBrand);

  const productRows = await queryAll<any>(
    `SELECT p.*, b.name as brand_name, b.slug as brand_slug, b.origin_city, b.origin_state,
            b.region, b.craft_tradition, b.accent_color, b.aesthetic_tags, b.values_badges
     FROM products p
     JOIN brands b ON p.brand_id = b.id
     WHERE b.verification_status = 'verified'
     ORDER BY p.is_featured DESC, p.created_at DESC`
  );
  let products = productRows.map(parseProduct);

  if (aesthetic && aesthetic !== 'All') {
    brands = brands.filter((b) => b.aesthetic_tags.includes(aesthetic));
    products = products.filter((p) => p.aesthetic_tags?.includes(aesthetic));
  }

  if (category && category !== 'All') {
    products = products.filter((p) => p.category === category);
  }

  if (q) {
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.brand_name.toLowerCase().includes(q) ||
        p.origin_city.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
    brands = brands.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.tagline.toLowerCase().includes(q) ||
        b.origin_city.toLowerCase().includes(q) ||
        b.craft_tradition.toLowerCase().includes(q)
    );
  }

  const campaigns = await queryAll<any>(
    `SELECT c.*, b.name as brand_name, b.slug as brand_slug, b.origin_city, b.accent_color
     FROM campaigns c
     JOIN brands b ON c.brand_id = b.id
     WHERE c.status = 'active' AND b.verification_status = 'verified'
     ORDER BY c.created_at DESC`
  );

  // Community Collections with items
  const collectionsRows = await queryAll<any>('SELECT * FROM collections ORDER BY created_at DESC');
  const collections = [];
  for (const c of collectionsRows) {
    const items = await queryAll<any>(
      `SELECT p.id, p.name, p.price_inr, p.art_theme, p.image_url, b.name as brand_name, b.origin_city
       FROM collection_items ci
       JOIN products p ON ci.product_id = p.id
       JOIN brands b ON p.brand_id = b.id
       WHERE ci.collection_id = ?`,
      [c.id]
    );
    collections.push({
      ...c,
      items: items.map((i) => ({ ...i, art_theme: JSON.parse(i.art_theme || '{}') })),
    });
  }

  // Followed brand IDs for current user
  let followedBrandIds: string[] = [];
  if (req.user) {
    const follows = await queryAll<{ brand_id: string }>('SELECT brand_id FROM brand_follows WHERE user_id = ?', [
      req.user.id,
    ]);
    followedBrandIds = follows.map((f) => f.brand_id);
  }

  // Discovery Graph connecting Regions -> Crafts -> Brands -> Products
  const graph = brands.map((b) => ({
    id: b.id,
    slug: b.slug,
    name: b.name,
    founder: b.founder_name,
    city: b.origin_city,
    region: b.region,
    craft: b.craft_tradition,
    accent: b.accent_color,
    products: products.filter((p) => p.brand_id === b.id).map((p) => ({ id: p.id, name: p.name, price_inr: p.price_inr })),
  }));

  res.json({
    brands,
    products,
    campaigns,
    hiddenGems: brands.filter((b) => b.is_hidden_gem),
    newAndNoticed: brands.filter((b) => b.is_new_noticed),
    weeklyDrops: products.filter((p) => p.is_weekly_drop),
    collections,
    followedBrandIds,
    graph,
    aesthetics: ['All', 'Slow Craft', 'Urban Brutalism', 'Ayurvedic Future', 'Zero-Waste', 'Tech-Artisan', 'Monsoon Minimal'],
    categories: ['All', 'Home & Living', 'Apparel & Textile', 'Botanical Skincare', 'Craft Tech', 'Artisanal Pantry', 'Objects & Accessories'],
  });
});

app.post('/api/collections', requireAuth, async (req: AuthedRequest, res) => {
  const { title, description, moodTag = 'Slow Craft', productIds = [] } = req.body || {};
  if (!title || !description) {
    res.status(400).json({ error: 'Title and description are required.' });
    return;
  }
  const id = `col_${crypto.randomBytes(4).toString('hex')}`;
  const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
  await execute(
    `INSERT INTO collections (id, slug, title, curator_name, curator_city, description, mood_tag, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, slug, title, req.user!.name, 'India', description, moodTag, new Date().toISOString()]
  );
  for (const pid of Array.isArray(productIds) ? productIds.slice(0, 6) : []) {
    await execute('INSERT INTO collection_items (collection_id, product_id) VALUES (?, ?)', [id, String(pid)]);
  }
  res.status(201).json({ id, slug });
});

app.get('/api/brands/:slug', optionalAuth, async (req: AuthedRequest, res) => {
  const slug = String(req.params.slug);
  const row = await queryOne<any>('SELECT * FROM brands WHERE slug = ?', [slug]);
  if (!row) {
    res.status(404).json({ error: 'Brand not found' });
    return;
  }
  await execute('UPDATE brands SET discovery_views = discovery_views + 1 WHERE id = ?', [row.id]);
  await execute('INSERT INTO brand_events (id, brand_id, event_type, created_at) VALUES (?, ?, ?, ?)', [
    `evt_${crypto.randomBytes(5).toString('hex')}`,
    row.id,
    'view',
    new Date().toISOString(),
  ]);

  const brand = parseBrand({ ...row, discovery_views: Number(row.discovery_views) + 1 });
  const products = (await queryAll<any>('SELECT * FROM products WHERE brand_id = ? ORDER BY is_featured DESC', [row.id])).map(
    (p) => parseProduct({ ...p, brand_name: brand.name, brand_slug: brand.slug, origin_city: brand.origin_city, accent_color: brand.accent_color })
  );

  const campaigns = await queryAll<any>("SELECT * FROM campaigns WHERE brand_id = ? AND status = 'active'", [row.id]);

  let isFollowing = false;
  if (req.user) {
    const f = await queryOne('SELECT 1 FROM brand_follows WHERE user_id = ? AND brand_id = ?', [req.user.id, row.id]);
    isFollowing = Boolean(f);
  }

  res.json({ brand, products, campaigns, isFollowing });
});

app.post('/api/brands/:id/follow', requireAuth, async (req: AuthedRequest, res) => {
  const brandId = String(req.params.id);
  const exists = await queryOne('SELECT 1 FROM brand_follows WHERE user_id = ? AND brand_id = ?', [
    req.user!.id,
    brandId,
  ]);

  if (exists) {
    await execute('DELETE FROM brand_follows WHERE user_id = ? AND brand_id = ?', [req.user!.id, brandId]);
    await execute('UPDATE brands SET followers_count = CASE WHEN followers_count > 0 THEN followers_count - 1 ELSE 0 END WHERE id = ?', [
      brandId,
    ]);
    res.json({ following: false });
  } else {
    await execute('INSERT INTO brand_follows (user_id, brand_id) VALUES (?, ?)', [req.user!.id, brandId]);
    await execute('UPDATE brands SET followers_count = followers_count + 1 WHERE id = ?', [brandId]);
    res.json({ following: true });
  }
});

app.get('/api/products/:id', async (req, res) => {
  const prodParam = String(req.params.id);
  const row = await queryOne<any>(
    `SELECT p.*, b.name as brand_name, b.slug as brand_slug, b.origin_city, b.origin_state,
            b.tagline as brand_tagline, b.accent_color, b.founder_name, b.values_badges
     FROM products p
     JOIN brands b ON p.brand_id = b.id
     WHERE p.id = ? OR p.slug = ?`,
    [prodParam, prodParam]
  );

  if (!row) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const reviews = await queryAll<any>('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC', [row.id]);
  res.json({ product: parseProduct(row), reviews });
});

// STRICT VERIFIED-PURCHASE REVIEWS
const reviewSchema = z.object({
  authorCity: z.string().min(2).max(60).default('India'),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3).max(120),
  body: z.string().min(8).max(1200),
});

app.post('/api/products/:id/reviews', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = reviewSchema.safeParse({ ...req.body, rating: Number(req.body?.rating) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review input' });
    return;
  }

  const prodId = String(req.params.id);
  const prod = await queryOne<any>('SELECT id FROM products WHERE id = ?', [prodId]);
  if (!prod) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  // Verify the authenticated user has actually purchased this product
  const purchase = await queryOne<any>(
    `SELECT oi.id FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE oi.product_id = ? AND (o.user_id = ? OR LOWER(o.customer_email) = ?) AND o.status != 'Returned'`,
    [prod.id, req.user!.id, req.user!.email.toLowerCase()]
  );

  if (!purchase) {
    res.status(403).json({
      error: 'Only verified purchasers of this object can publish a review.',
    });
    return;
  }

  const id = `rev_${crypto.randomBytes(5).toString('hex')}`;
  await execute(
    `INSERT INTO reviews (id, product_id, user_id, author_name, author_city, rating, title, body, verified_purchase, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [id, prod.id, req.user!.id, req.user!.name, parsed.data.authorCity, parsed.data.rating, parsed.data.title, parsed.data.body, new Date().toISOString()]
  );

  const stats = await queryOne<{ cnt: number; avg_rating: number }>(
    'SELECT COUNT(*) as cnt, AVG(rating) as avg_rating FROM reviews WHERE product_id = ?',
    [prod.id]
  );

  if (stats) {
    await execute('UPDATE products SET rating = ?, reviews_count = ? WHERE id = ?', [
      Number(Number(stats.avg_rating).toFixed(1)),
      Number(stats.cnt),
      prod.id,
    ]);
  }

  res.status(201).json({
    id,
    rating: parsed.data.rating,
    author_name: req.user!.name,
    author_city: parsed.data.authorCity,
    title: parsed.data.title,
    body: parsed.data.body,
    verified_purchase: 1,
  });
});

// ---------------- AI ENGINE ----------------
app.post('/api/ai/discover', async (req, res) => {
  const { personality = [], interests = [], needOrPrompt = '', budgetMaxInr = 5000, occasion = '' } = req.body || {};
  const result = await discoverForShopper({
    personality: Array.isArray(personality) ? personality : [],
    interests: Array.isArray(interests) ? interests : [],
    needOrPrompt: String(needOrPrompt),
    budgetMaxInr: Number(budgetMaxInr) || 5000,
    occasion: String(occasion),
  });
  res.json(result);
});

app.post('/api/ai/seller-assist', requireAuth, async (req: AuthedRequest, res) => {
  const { mode = 'description', brandName = 'Your Brand', originCity = 'Jaipur', category = 'Home & Living', productName, rawNotes, priceInr, brandId } =
    req.body || {};
  const result = await generateSellerInsights({
    mode,
    brandName,
    originCity,
    category,
    productName,
    rawNotes,
    priceInr: priceInr ? Number(priceInr) : undefined,
    brandId,
  });
  res.json(result);
});

// ---------------- SHIPPING & PAYMENTS ----------------
app.get('/api/shipping/serviceability', async (req, res) => {
  const pincode = String(req.query.pincode || '').trim();
  const pickup = String(req.query.pickup || '302029').trim();
  if (!/^\d{6}$/.test(pincode)) {
    res.status(400).json({ error: 'Enter a valid 6-digit Indian PIN code.' });
    return;
  }
  const info = await checkServiceability(pickup, pincode);
  res.json(info);
});

app.get('/api/shipping/track/:trackingId', async (req, res) => {
  const info = await trackShipment(String(req.params.trackingId));
  res.json(info);
});

app.post('/api/payments/razorpay/order', async (req, res) => {
  const amountInr = Number(req.body?.amountInr || 0);
  if (amountInr <= 0) {
    res.status(400).json({ error: 'Invalid payment amount' });
    return;
  }
  const rzp = await createPaymentOrder(amountInr, `rcpt_${Date.now()}`);
  res.json(rzp);
});

// ---------------- PROMO & ORDERS (ATOMIC STOCK + PRIVACY) ----------------
app.post('/api/promo/validate', async (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'Enter a promo code' });
    return;
  }
  const campaign = await queryOne<any>("SELECT * FROM campaigns WHERE UPPER(promo_code) = ? AND status = 'active'", [code]);
  if (!campaign) {
    res.status(404).json({ error: 'Promo code not found or expired' });
    return;
  }
  res.json({ code: campaign.promo_code, discountPercent: campaign.discount_percent, title: campaign.title });
});

const orderSchema = z.object({
  items: z.array(z.object({ productId: z.string(), variant: z.string().optional(), quantity: z.number().int().min(1).max(20) })).min(1),
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(8),
  shippingAddress: z.object({
    line1: z.string().min(4),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().regex(/^\d{6}$/, 'PIN code must be 6 digits'),
  }),
  paymentMethod: z.enum(['Razorpay UPI', 'Razorpay Card', 'NetBanking', 'COD', 'UPI', 'Card']),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
  promoCode: z.string().optional(),
});

app.post('/api/orders', optionalAuth, async (req: AuthedRequest, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order details.' });
    return;
  }
  const { items, customerName, customerEmail, customerPhone, shippingAddress, paymentMethod, razorpayOrderId, razorpayPaymentId, razorpaySignature, promoCode } =
    parsed.data;

  // Verify Razorpay signature for prepaid orders
  if (paymentMethod !== 'COD') {
    if (!razorpayOrderId || !razorpayPaymentId || !verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature || '')) {
      res.status(400).json({ error: 'Payment verification failed.' });
      return;
    }
  }

  let subtotal = 0;
  const resolvedItems: any[] = [];

  for (const item of items) {
    const prod = await queryOne<any>(
      'SELECT p.*, b.name as brand_name FROM products p JOIN brands b ON p.brand_id = b.id WHERE p.id = ?',
      [item.productId]
    );
    if (!prod) {
      res.status(400).json({ error: `Product ${item.productId} not found.` });
      return;
    }
    if (Number(prod.stock) < item.quantity) {
      res.status(409).json({ error: `Insufficient stock for "${prod.name}" (only ${prod.stock} left).` });
      return;
    }
    subtotal += Number(prod.price_inr) * item.quantity;
    resolvedItems.push({ prod, qty: item.quantity, variant: item.variant || 'Standard' });
  }

  // Atomic stock decrement with guard
  for (const ri of resolvedItems) {
    const upd = await execute('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?', [ri.qty, ri.prod.id, ri.qty]);
    if (upd.changes === 0) {
      res.status(409).json({ error: `Stock just ran out for "${ri.prod.name}".` });
      return;
    }
  }

  let discountInr = 0;
  let appliedPromo: string | null = null;
  if (promoCode) {
    const camp = await queryOne<any>("SELECT * FROM campaigns WHERE UPPER(promo_code) = ? AND status = 'active'", [
      promoCode.trim().toUpperCase(),
    ]);
    if (camp) {
      discountInr = Math.round((subtotal * Number(camp.discount_percent)) / 100);
      appliedPromo = camp.promo_code;
    }
  }

  const shipInfo = await checkServiceability('302029', shippingAddress.pincode);
  const shippingInr = subtotal >= 1999 ? 0 : shipInfo.rateInr;
  const totalInr = Math.max(0, subtotal - discountInr + shippingInr);
  const orderId = `ord_${crypto.randomBytes(5).toString('hex')}`;
  const orderNumber = `MERE-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const trackingId = `SRK${Math.floor(1000000 + Math.random() * 9000000)}`;
  const now = new Date().toISOString();

  await execute(
    `INSERT INTO orders (
      id, order_number, user_id, customer_name, customer_email, customer_phone,
      shipping_address, payment_method, payment_status, razorpay_order_id, razorpay_payment_id,
      promo_code, discount_inr, shipping_inr, total_inr, status, refund_status, refund_amount_inr,
      tracking_partner, tracking_id, return_reason, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'none', 0, ?, ?, NULL, ?)`,
    [
      orderId, orderNumber, req.user?.id || null, customerName, customerEmail.toLowerCase(), customerPhone,
      JSON.stringify(shippingAddress), paymentMethod, paymentMethod === 'COD' ? 'Pay on Delivery' : 'Paid',
      razorpayOrderId || null, razorpayPaymentId || null, appliedPromo, discountInr, shippingInr, totalInr,
      'Confirmed', shipInfo.courierName, trackingId, now
    ]
  );

  for (const ri of resolvedItems) {
    await execute(
      `INSERT INTO order_items (id, order_id, product_id, brand_id, product_name, brand_name, variant, quantity, unit_price_inr, item_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed')`,
      [
        `oi_${crypto.randomBytes(5).toString('hex')}`,
        orderId,
        ri.prod.id,
        ri.prod.brand_id,
        ri.prod.name,
        ri.prod.brand_name,
        ri.variant,
        ri.qty,
        ri.prod.price_inr,
      ]
    );
  }

  res.status(201).json({
    order: {
      id: orderId,
      order_number: orderNumber,
      total_inr: totalInr,
      discount_inr: discountInr,
      shipping_inr: shippingInr,
      status: 'Confirmed',
      tracking_partner: shipInfo.courierName,
      tracking_id: trackingId,
      created_at: now,
    },
  });
});

// STRICT ORDER PRIVACY: Authenticated user OR exact (orderNumber + email) match
app.get('/api/orders', optionalAuth, async (req: AuthedRequest, res) => {
  const email = String(req.query.email || '').trim().toLowerCase();
  const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();

  let orders: any[] = [];
  if (req.user) {
    if (orderNumber) {
      orders = await queryAll(
        'SELECT * FROM orders WHERE UPPER(order_number) = ? AND (user_id = ? OR LOWER(customer_email) = ?)',
        [orderNumber, req.user.id, req.user.email.toLowerCase()]
      );
    } else {
      orders = await queryAll(
        'SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC',
        [req.user.id, req.user.email.toLowerCase()]
      );
    }
  } else if (orderNumber && email) {
    orders = await queryAll(
      'SELECT * FROM orders WHERE UPPER(order_number) = ? AND LOWER(customer_email) = ?',
      [orderNumber, email]
    );
  } else {
    res.status(401).json({ error: 'Sign in to view your orders, or provide both Order Number and Email.' });
    return;
  }

  const enriched = [];
  for (const o of orders) {
    const items = await queryAll('SELECT * FROM order_items WHERE order_id = ?', [o.id]);
    enriched.push({
      ...o,
      shipping_address: JSON.parse(o.shipping_address || '{}'),
      items,
    });
  }

  res.json({ orders: enriched });
});

app.post('/api/orders/:id/return', requireAuth, async (req: AuthedRequest, res) => {
  const orderId = String(req.params.id);
  const { reason = 'Size / Craft mismatch' } = req.body || {};
  const ord = await queryOne<any>(
    'SELECT * FROM orders WHERE id = ? AND (user_id = ? OR LOWER(customer_email) = ?)',
    [orderId, req.user!.id, req.user!.email.toLowerCase()]
  );
  if (!ord) {
    res.status(404).json({ error: 'Order not found or unauthorized' });
    return;
  }
  await execute("UPDATE orders SET status = 'Return Requested', refund_status = 'requested', return_reason = ? WHERE id = ?", [
    reason,
    ord.id,
  ]);
  res.json({ ok: true, status: 'Return Requested', refund_status: 'requested', return_reason: reason });
});

// ---------------- SELLER ECOSYSTEM (OWNERSHIP ENFORCED + REAL ANALYTICS) ----------------
app.get('/api/seller/studio', requireAuth, async (req: AuthedRequest, res) => {
  const brands = (await queryAll<any>('SELECT * FROM brands WHERE owner_id = ?', [req.user!.id])).map(parseBrand);
  if (brands.length === 0) {
    res.json({ brands: [], products: [], orders: [], campaigns: [], analytics: null });
    return;
  }

  const brandIds = brands.map((b) => b.id);
  const placeholders = brandIds.map(() => '?').join(',');

  const products = (
    await queryAll<any>(`SELECT * FROM products WHERE brand_id IN (${placeholders}) ORDER BY created_at DESC`, brandIds)
  ).map(parseProduct);

  const campaigns = await queryAll<any>(
    `SELECT * FROM campaigns WHERE brand_id IN (${placeholders}) ORDER BY created_at DESC`,
    brandIds
  );

  const orderItems = await queryAll<any>(
    `SELECT oi.*, o.order_number, o.customer_name, o.shipping_address, o.status as order_status, o.payment_method, o.created_at as order_created_at
     FROM order_items oi
     JOIN orders o ON oi.order_id = o.id
     WHERE oi.brand_id IN (${placeholders})
     ORDER BY o.created_at DESC`,
    brandIds
  );

  const totalRevenue = orderItems.reduce((sum, i) => sum + Number(i.unit_price_inr) * Number(i.quantity), 0);
  const totalViews = brands.reduce((sum, b) => sum + Number(b.discovery_views || 0), 0);
  const totalFollowers = brands.reduce((sum, b) => sum + Number(b.followers_count || 0), 0);

  // Real 7-day daily trend aggregated from brand_events and order_items
  const events = await queryAll<any>(
    `SELECT created_at FROM brand_events WHERE brand_id IN (${placeholders})`,
    brandIds
  );

  const weeklyTrend = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const dayKey = d.toISOString().slice(0, 10);
    const dayLabel = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const dayViews = events.filter((e) => String(e.created_at).startsWith(dayKey)).length;
    const dayRev = orderItems
      .filter((oi) => String(oi.order_created_at).startsWith(dayKey))
      .reduce((s, oi) => s + Number(oi.unit_price_inr) * Number(oi.quantity), 0);
    weeklyTrend.push({ day: dayLabel, views: dayViews, revenue: dayRev });
  }

  res.json({
    brands,
    products,
    campaigns,
    orders: orderItems.map((oi) => ({
      ...oi,
      shipping_address: JSON.parse(oi.shipping_address || '{}'),
    })),
    analytics: {
      totalRevenueInr: totalRevenue,
      totalOrders: new Set(orderItems.map((o) => o.order_id)).size,
      totalViews,
      totalFollowers,
      weeklyTrend,
    },
  });
});

app.post('/api/seller/onboard', requireAuth, async (req: AuthedRequest, res) => {
  const {
    name,
    tagline,
    originCity,
    originState = 'India',
    region = 'India',
    craftTradition = 'Independent Studio Craft',
    founderName,
    founderQuote,
    storyBody,
    aestheticTags = ['Slow Craft'],
    valuesBadges = ['Small-Batch', 'Made in India'],
    accentColor = '#C84B31',
    imageUrl = null,
    firstProduct,
  } = req.body || {};

  if (!name || !tagline || !originCity) {
    res.status(400).json({ error: 'Brand name, tagline, and origin city are required.' });
    return;
  }

  await execute("UPDATE users SET role = 'seller' WHERE id = ?", [req.user!.id]);

  const brandId = `brd_${crypto.randomBytes(4).toString('hex')}`;
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    crypto.randomBytes(2).toString('hex');

  const now = new Date().toISOString();
  const chapters = [
    {
      title: `01 / Born in ${originCity}`,
      body: storyBody || `${name} was founded in ${originCity} to bring honest, small-batch craftsmanship directly to Indian homes.`,
      highlight: `Direct-from-studio in ${originCity}, ${originState}.`,
    },
  ];

  // New startups start as 'verified' or 'pending' — let's set 'verified' for immediate showcase OR allow admin moderation toggle
  await execute(
    `INSERT INTO brands (
      id, slug, owner_id, name, tagline, origin_city, origin_state, region, craft_tradition, founded_year,
      founder_name, founder_quote, story_chapters, aesthetic_tags, values_badges,
      accent_color, hero_art, image_url, verification_status, followers_count, discovery_views,
      is_rising, is_hidden_gem, is_new_noticed, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', 1, 1, 1, 0, 1, ?)`,
    [
      brandId, slug, req.user!.id, name.trim(), tagline.trim(), originCity.trim(), originState.trim(),
      region, craftTradition, new Date().getFullYear(), founderName || req.user!.name, founderQuote || tagline,
      JSON.stringify(chapters), JSON.stringify(aestheticTags), JSON.stringify(valuesBadges),
      accentColor, 'terracotta-arch', imageUrl, now
    ]
  );

  if (firstProduct?.name && firstProduct?.priceInr) {
    const prodId = `prd_${crypto.randomBytes(4).toString('hex')}`;
    const prodSlug = firstProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await execute(
      `INSERT INTO products (
        id, brand_id, slug, name, subtitle, category, price_inr, compare_at_inr,
        description, why_it_exists, materials, craft_origin, craft_tags, variants,
        personality_tags, interest_tags, occasion_tags, art_theme, image_url,
        stock, is_featured, is_launch_drop, is_weekly_drop, rating, reviews_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, 5.0, 0, ?)`,
      [
        prodId, brandId, prodSlug, firstProduct.name, firstProduct.subtitle || `Handcrafted in ${originCity}`,
        firstProduct.category || 'Home & Living', Number(firstProduct.priceInr),
        firstProduct.description || tagline, firstProduct.whyItExists || `Created in ${originCity} with zero mass-production shortcuts.`,
        firstProduct.materials || 'Locally sourced natural materials', `${originCity}, ${originState}`,
        JSON.stringify([craftTradition]), JSON.stringify([{ name: 'Edition', options: ['Studio Standard'] }]),
        JSON.stringify(['Creative', 'Mindful', 'Minimalist']), JSON.stringify([firstProduct.category || 'Craft', originCity]),
        JSON.stringify(['Everyday', 'Gifting']),
        JSON.stringify({ palette: [accentColor, '#F7F4EE', '#141413'], motif: 'carafe', badge: 'NEW LAUNCH' }),
        firstProduct.imageUrl || null, Number(firstProduct.stock || 20), now
      ]
    );
  }

  const updatedUser: AuthUser = { ...req.user!, role: 'seller' };
  res.status(201).json({ brandId, slug, token: signToken(updatedUser), user: updatedUser });
});

app.post('/api/seller/products', requireAuth, async (req: AuthedRequest, res) => {
  const { brandId, name, subtitle, category, priceInr, description, whyItExists, materials, stock = 20, imageUrl = null, personalityTags = ['Creative', 'Minimalist'] } =
    req.body || {};
  const brand = await queryOne<any>('SELECT * FROM brands WHERE id = ? AND owner_id = ?', [brandId, req.user!.id]);
  if (!brand) {
    res.status(403).json({ error: 'Brand not found or unauthorized' });
    return;
  }
  const prodId = `prd_${crypto.randomBytes(4).toString('hex')}`;
  const slug = `${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
  await execute(
    `INSERT INTO products (
      id, brand_id, slug, name, subtitle, category, price_inr, compare_at_inr,
      description, why_it_exists, materials, craft_origin, craft_tags, variants,
      personality_tags, interest_tags, occasion_tags, art_theme, image_url,
      stock, is_featured, is_launch_drop, is_weekly_drop, rating, reviews_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 0, 5.0, 0, ?)`,
    [
      prodId, brandId, slug, name, subtitle || `Small-batch ${category} from ${brand.origin_city}`,
      category || 'Home & Living', Number(priceInr), description || '', whyItExists || '',
      materials || 'Natural regional materials', `${brand.origin_city}, ${brand.origin_state}`,
      JSON.stringify([brand.craft_tradition || 'Studio Craft']),
      JSON.stringify([{ name: 'Edition', options: ['Standard', 'Collector'] }]),
      JSON.stringify(personalityTags), JSON.stringify([category, brand.origin_city]),
      JSON.stringify(['Gifting', 'Daily Ritual']),
      JSON.stringify({ palette: [brand.accent_color, '#F7F4EE', '#141413'], motif: 'carafe', badge: 'STUDIO DROP' }),
      imageUrl, Number(stock), new Date().toISOString()
    ]
  );

  res.status(201).json({ id: prodId, slug });
});

app.patch('/api/seller/products/:id', requireAuth, async (req: AuthedRequest, res) => {
  const { stock, priceInr, isLaunchDrop } = req.body || {};
  const prodId = String(req.params.id);
  const prod = await queryOne<any>(
    'SELECT p.id FROM products p JOIN brands b ON p.brand_id = b.id WHERE p.id = ? AND b.owner_id = ?',
    [prodId, req.user!.id]
  );
  if (!prod) {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  if (stock !== undefined) await execute('UPDATE products SET stock = ? WHERE id = ?', [Number(stock), prod.id]);
  if (priceInr !== undefined) await execute('UPDATE products SET price_inr = ? WHERE id = ?', [Number(priceInr), prod.id]);
  if (isLaunchDrop !== undefined) await execute('UPDATE products SET is_launch_drop = ? WHERE id = ?', [isLaunchDrop ? 1 : 0, prod.id]);
  res.json({ ok: true });
});

// SELLER-SPECIFIC ORDER ITEM STATUS UPDATE (OWNERSHIP ENFORCED)
app.patch('/api/seller/orders/:orderId/status', requireAuth, async (req: AuthedRequest, res) => {
  const { status } = req.body || {};
  const allowed = ['Confirmed', 'Crafted & Packed', 'Shipped', 'Out for Delivery', 'Delivered'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  const orderId = String(req.params.orderId);
  const sellerBrands = await queryAll<{ id: string }>('SELECT id FROM brands WHERE owner_id = ?', [req.user!.id]);
  if (sellerBrands.length === 0) {
    res.status(403).json({ error: 'No seller brands found' });
    return;
  }
  const brandIds = sellerBrands.map((b) => b.id);
  const placeholders = brandIds.map(() => '?').join(',');

  const ownedItems = await queryAll<any>(
    `SELECT id FROM order_items WHERE order_id = ? AND brand_id IN (${placeholders})`,
    [orderId, ...brandIds]
  );
  if (ownedItems.length === 0) {
    res.status(403).json({ error: 'You do not own any items in this order.' });
    return;
  }

  await execute(
    `UPDATE order_items SET item_status = ? WHERE order_id = ? AND brand_id IN (${placeholders})`,
    [status, orderId, ...brandIds]
  );
  await execute('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
  res.json({ ok: true, status });
});

app.post('/api/seller/campaigns', requireAuth, async (req: AuthedRequest, res) => {
  const { brandId, title, subtitle, promoCode, discountPercent = 10 } = req.body || {};
  const brand = await queryOne('SELECT id FROM brands WHERE id = ? AND owner_id = ?', [brandId, req.user!.id]);
  if (!brand) {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  const id = `cmp_${crypto.randomBytes(4).toString('hex')}`;
  const endsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  await execute(
    `INSERT INTO campaigns (id, brand_id, title, subtitle, promo_code, discount_percent, ends_at, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    [id, brandId, title, subtitle || 'Limited Indie Launch Drop', String(promoCode).toUpperCase(), Number(discountPercent), endsAt, new Date().toISOString()]
  );
  res.status(201).json({ id });
});

// ---------------- ADMIN MODERATION & REFUNDS ----------------
app.get('/api/admin/overview', requireAuth, requireRole('admin'), async (_req, res) => {
  const brands = (await queryAll<any>('SELECT * FROM brands ORDER BY created_at DESC')).map(parseBrand);
  const orders = await queryAll<any>('SELECT * FROM orders ORDER BY created_at DESC LIMIT 50');
  res.json({
    brands,
    orders: orders.map((o) => ({ ...o, shipping_address: JSON.parse(o.shipping_address || '{}') })),
  });
});

app.patch('/api/admin/brands/:id/verify', requireAuth, requireRole('admin'), async (req, res) => {
  const status = String(req.body?.verificationStatus || '');
  if (!['pending', 'verified', 'rejected'].includes(status)) {
    res.status(400).json({ error: 'Invalid verification status' });
    return;
  }
  await execute('UPDATE brands SET verification_status = ? WHERE id = ?', [status, String(req.params.id)]);
  res.json({ ok: true, verification_status: status });
});

app.patch('/api/admin/orders/:id/refund', requireAuth, requireRole('admin'), async (req, res) => {
  const orderId = String(req.params.id);
  const ord = await queryOne<any>('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!ord) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  await execute("UPDATE orders SET status = 'Returned', refund_status = 'refunded', refund_amount_inr = ? WHERE id = ?", [
    ord.total_inr,
    orderId,
  ]);
  res.json({ ok: true, refund_status: 'refunded', refund_amount_inr: ord.total_inr });
});

// Serve built frontend in production
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

async function bootstrap() {
  await initSchema();
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`MERÉ API & Marketplace Server (${dbDriver}) listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start MERÉ server:', err);
  process.exit(1);
});

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { initSchema, db } from './db';
import { seedDatabase } from './seed';
import { discoverForShopper, generateSellerInsights } from './aiEngine';

const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || 'mere_indie_marketplace_dev_secret_2026';

initSchema();
seedDatabase();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'shopper' | 'seller';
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

function parseBrand(row: any) {
  if (!row) return null;
  return {
    ...row,
    story_chapters: JSON.parse(row.story_chapters || '[]'),
    aesthetic_tags: JSON.parse(row.aesthetic_tags || '[]'),
    values_badges: JSON.parse(row.values_badges || '[]'),
    is_rising: Boolean(row.is_rising),
  };
}

function parseProduct(row: any) {
  if (!row) return null;
  return {
    ...row,
    variants: JSON.parse(row.variants || '[]'),
    personality_tags: JSON.parse(row.personality_tags || '[]'),
    interest_tags: JSON.parse(row.interest_tags || '[]'),
    occasion_tags: JSON.parse(row.occasion_tags || '[]'),
    art_theme: JSON.parse(row.art_theme || '{}'),
    aesthetic_tags: row.aesthetic_tags ? JSON.parse(row.aesthetic_tags) : undefined,
    values_badges: row.values_badges ? JSON.parse(row.values_badges) : undefined,
    is_featured: Boolean(row.is_featured),
    is_launch_drop: Boolean(row.is_launch_drop),
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, platform: 'MERÉ', timestamp: new Date().toISOString() });
});

// ---------------- AUTH ----------------
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role = 'shopper', city = 'Bengaluru' } = req.body || {};
  if (!name || !email || !password) {
    res.status(400).json({ error: 'Name, email, and password are required.' });
    return;
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const id = `usr_${crypto.randomBytes(5).toString('hex')}`;
  const hash = bcrypt.hashSync(password, 10);
  const safeRole = role === 'seller' ? 'seller' : 'shopper';
  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, role, city, interests, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, name.trim(), email.toLowerCase().trim(), hash, safeRole, city, '[]', new Date().toISOString());

  const userPayload: AuthUser = { id, email: email.toLowerCase().trim(), name: name.trim(), role: safeRole };
  res.status(201).json({ token: signToken(userPayload), user: { ...userPayload, city } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim()) as any;
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const payload: AuthUser = { id: user.id, email: user.email, name: user.name, role: user.role };
  res.json({ token: signToken(payload), user: { ...payload, city: user.city } });
});

app.post('/api/auth/demo', (req, res) => {
  const { role = 'shopper' } = req.body || {};
  const targetEmail = role === 'seller' ? 'meera@koraandclay.in' : 'aarav@mere.in';
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(targetEmail) as any;
  if (!user) {
    res.status(404).json({ error: 'Demo account not found' });
    return;
  }
  const payload: AuthUser = { id: user.id, email: user.email, name: user.name, role: user.role };
  res.json({ token: signToken(payload), user: { ...payload, city: user.city } });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const user = db.prepare('SELECT id, name, email, role, city, interests FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ ...user, interests: JSON.parse(user.interests || '[]') });
});

// ---------------- DISCOVERY & CATALOG ----------------
app.get('/api/discover', optionalAuth, (req: AuthedRequest, res) => {
  const aesthetic = String(req.query.aesthetic || '').trim();
  const category = String(req.query.category || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();

  const brandRows = db.prepare('SELECT * FROM brands ORDER BY discovery_views DESC').all() as any[];
  let brands = brandRows.map(parseBrand);

  const productRows = db
    .prepare(
      `SELECT p.*, b.name as brand_name, b.slug as brand_slug, b.origin_city, b.origin_state,
              b.accent_color, b.aesthetic_tags, b.values_badges
       FROM products p
       JOIN brands b ON p.brand_id = b.id
       ORDER BY p.is_featured DESC, p.created_at DESC`
    )
    .all() as any[];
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
        b.origin_city.toLowerCase().includes(q)
    );
  }

  const campaigns = db
    .prepare(
      `SELECT c.*, b.name as brand_name, b.slug as brand_slug, b.origin_city, b.accent_color
       FROM campaigns c
       JOIN brands b ON c.brand_id = b.id
       WHERE c.status = 'active'
       ORDER BY c.created_at DESC`
    )
    .all();

  res.json({
    brands,
    products,
    campaigns,
    aesthetics: ['All', 'Slow Craft', 'Urban Brutalism', 'Ayurvedic Future', 'Zero-Waste', 'Tech-Artisan', 'Monsoon Minimal'],
    categories: ['All', 'Home & Living', 'Apparel & Textile', 'Botanical Skincare', 'Craft Tech', 'Artisanal Pantry', 'Objects & Accessories'],
  });
});

app.get('/api/brands/:slug', optionalAuth, (req: AuthedRequest, res) => {
  const slug = String(req.params.slug);
  const row = db.prepare('SELECT * FROM brands WHERE slug = ?').get(slug) as any;
  if (!row) {
    res.status(404).json({ error: 'Brand not found' });
    return;
  }
  db.prepare('UPDATE brands SET discovery_views = discovery_views + 1 WHERE id = ?').run(row.id);
  const brand = parseBrand({ ...row, discovery_views: row.discovery_views + 1 });
  const products = (
    db.prepare('SELECT * FROM products WHERE brand_id = ? ORDER BY is_featured DESC').all(row.id) as any[]
  ).map((p) => parseProduct({ ...p, brand_name: brand.name, brand_slug: brand.slug, origin_city: brand.origin_city, accent_color: brand.accent_color }));

  const campaigns = db
    .prepare("SELECT * FROM campaigns WHERE brand_id = ? AND status = 'active'")
    .all(row.id);

  let isFollowing = false;
  if (req.user) {
    const f = db
      .prepare('SELECT 1 FROM brand_follows WHERE user_id = ? AND brand_id = ?')
      .get(req.user.id, row.id);
    isFollowing = Boolean(f);
  }

  res.json({ brand, products, campaigns, isFollowing });
});

app.post('/api/brands/:id/follow', requireAuth, (req: AuthedRequest, res) => {
  const brandId = String(req.params.id);
  const exists = db
    .prepare('SELECT 1 FROM brand_follows WHERE user_id = ? AND brand_id = ?')
    .get(req.user!.id, brandId);

  if (exists) {
    db.prepare('DELETE FROM brand_follows WHERE user_id = ? AND brand_id = ?').run(req.user!.id, brandId);
    db.prepare('UPDATE brands SET followers_count = MAX(0, followers_count - 1) WHERE id = ?').run(brandId);
    res.json({ following: false });
  } else {
    db.prepare('INSERT INTO brand_follows (user_id, brand_id) VALUES (?, ?)').run(req.user!.id, brandId);
    db.prepare('UPDATE brands SET followers_count = followers_count + 1 WHERE id = ?').run(brandId);
    res.json({ following: true });
  }
});

app.get('/api/products/:id', (req, res) => {
  const prodParam = String(req.params.id);
  const row = db
    .prepare(
      `SELECT p.*, b.name as brand_name, b.slug as brand_slug, b.origin_city, b.origin_state,
              b.tagline as brand_tagline, b.accent_color, b.founder_name, b.values_badges
       FROM products p
       JOIN brands b ON p.brand_id = b.id
       WHERE p.id = ? OR p.slug = ?`
    )
    .get(prodParam, prodParam) as any;

  if (!row) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const reviews = db
    .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC')
    .all(row.id);

  res.json({
    product: parseProduct(row),
    reviews,
  });
});

app.post('/api/products/:id/reviews', optionalAuth, (req: AuthedRequest, res) => {
  const { authorName, authorCity = 'India', rating, title, body } = req.body || {};
  if (!rating || !title || !body) {
    res.status(400).json({ error: 'Rating, title, and review body are required.' });
    return;
  }
  const prodIdParam = String(req.params.id);
  const prod = db.prepare('SELECT id FROM products WHERE id = ?').get(prodIdParam) as any;
  if (!prod) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const id = `rev_${crypto.randomBytes(5).toString('hex')}`;
  const cleanRating = Math.max(1, Math.min(5, Number(rating)));
  const name = req.user?.name || authorName || 'Meré Discoverer';

  db.prepare(
    `INSERT INTO reviews (id, product_id, user_id, author_name, author_city, rating, title, body, verified_purchase, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, prod.id, req.user?.id || null, name, authorCity, cleanRating, title, body, 1, new Date().toISOString());

  const stats = db
    .prepare('SELECT COUNT(*) as cnt, AVG(rating) as avg_rating FROM reviews WHERE product_id = ?')
    .get(prod.id) as { cnt: number; avg_rating: number };

  db.prepare('UPDATE products SET rating = ?, reviews_count = ? WHERE id = ?').run(
    Number(stats.avg_rating.toFixed(1)),
    stats.cnt,
    prod.id
  );

  res.status(201).json({ id, rating: cleanRating, author_name: name, author_city: authorCity, title, body });
});

// ---------------- AI ENGINE ----------------
app.post('/api/ai/discover', (req, res) => {
  const { personality = [], interests = [], needOrPrompt = '', budgetMaxInr = 5000, occasion = '' } = req.body || {};
  const result = discoverForShopper({
    personality: Array.isArray(personality) ? personality : [],
    interests: Array.isArray(interests) ? interests : [],
    needOrPrompt: String(needOrPrompt),
    budgetMaxInr: Number(budgetMaxInr) || 5000,
    occasion: String(occasion),
  });
  res.json(result);
});

app.post('/api/ai/seller-assist', (req, res) => {
  const { mode = 'description', brandName = 'Your Brand', originCity = 'Jaipur', category = 'Home & Living', productName, rawNotes, priceInr, brandId } =
    req.body || {};
  const result = generateSellerInsights({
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

// ---------------- PROMO & ORDERS ----------------
app.post('/api/promo/validate', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'Enter a promo code' });
    return;
  }
  const campaign = db
    .prepare("SELECT * FROM campaigns WHERE UPPER(promo_code) = ? AND status = 'active'")
    .get(code) as any;
  if (!campaign) {
    res.status(404).json({ error: 'Promo code not found or expired' });
    return;
  }
  res.json({ code: campaign.promo_code, discountPercent: campaign.discount_percent, title: campaign.title });
});

app.post('/api/orders', optionalAuth, (req: AuthedRequest, res) => {
  const { items, customerName, customerEmail, customerPhone, shippingAddress, paymentMethod = 'UPI', promoCode } = req.body || {};
  if (!Array.isArray(items) || items.length === 0 || !customerName || !customerEmail || !shippingAddress?.pincode) {
    res.status(400).json({ error: 'Missing required order or shipping details.' });
    return;
  }

  let subtotal = 0;
  const resolvedItems: any[] = [];

  for (const item of items) {
    const prod = db
      .prepare(
        `SELECT p.*, b.name as brand_name FROM products p JOIN brands b ON p.brand_id = b.id WHERE p.id = ?`
      )
      .get(item.productId) as any;
    if (!prod) {
      res.status(400).json({ error: `Product ${item.productId} not found.` });
      return;
    }
    const qty = Math.max(1, Number(item.quantity || 1));
    subtotal += prod.price_inr * qty;
    resolvedItems.push({ prod, qty, variant: item.variant || '' });
  }

  let discountInr = 0;
  let appliedPromo: string | null = null;
  if (promoCode) {
    const camp = db
      .prepare("SELECT * FROM campaigns WHERE UPPER(promo_code) = ? AND status = 'active'")
      .get(String(promoCode).trim().toUpperCase()) as any;
    if (camp) {
      discountInr = Math.round((subtotal * camp.discount_percent) / 100);
      appliedPromo = camp.promo_code;
    }
  }

  const shippingInr = subtotal >= 1999 ? 0 : 99;
  const totalInr = Math.max(0, subtotal - discountInr + shippingInr);
  const orderId = `ord_${crypto.randomBytes(5).toString('hex')}`;
  const orderNumber = `MERE-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const trackingPartners = ['Delhivery Surface', 'Shiprocket Air', 'BlueDart Craft'];
  const trackingPartner = trackingPartners[Math.floor(Math.random() * trackingPartners.length)];
  const trackingId = `IND${Math.floor(1000000 + Math.random() * 9000000)}`;
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO orders (
        id, order_number, user_id, customer_name, customer_email, customer_phone,
        shipping_address, payment_method, payment_status, promo_code, discount_inr,
        shipping_inr, total_inr, status, tracking_partner, tracking_id, return_reason, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      orderId,
      orderNumber,
      req.user?.id || null,
      customerName,
      customerEmail,
      customerPhone || '+91 98000 00000',
      JSON.stringify(shippingAddress),
      paymentMethod,
      paymentMethod === 'COD' ? 'Pay on Delivery' : 'Paid',
      appliedPromo,
      discountInr,
      shippingInr,
      totalInr,
      'Confirmed',
      trackingPartner,
      trackingId,
      null,
      now
    );

    const insertItem = db.prepare(
      `INSERT INTO order_items (id, order_id, product_id, brand_id, product_name, brand_name, variant, quantity, unit_price_inr)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const updateStock = db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?');

    for (const ri of resolvedItems) {
      insertItem.run(
        `oi_${crypto.randomBytes(5).toString('hex')}`,
        orderId,
        ri.prod.id,
        ri.prod.brand_id,
        ri.prod.name,
        ri.prod.brand_name,
        ri.variant,
        ri.qty,
        ri.prod.price_inr
      );
      updateStock.run(ri.qty, ri.prod.id);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.status(201).json({
    order: {
      id: orderId,
      order_number: orderNumber,
      total_inr: totalInr,
      discount_inr: discountInr,
      shipping_inr: shippingInr,
      status: 'Confirmed',
      tracking_partner: trackingPartner,
      tracking_id: trackingId,
      created_at: now,
    },
  });
});

app.get('/api/orders', optionalAuth, (req: AuthedRequest, res) => {
  const email = String(req.query.email || '').trim().toLowerCase();
  const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();

  let orders: any[] = [];
  if (orderNumber) {
    orders = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?').all(orderNumber) as any[];
  } else if (req.user) {
    orders = db
      .prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC')
      .all(req.user.id, req.user.email.toLowerCase()) as any[];
  } else if (email) {
    orders = db.prepare('SELECT * FROM orders WHERE LOWER(customer_email) = ? ORDER BY created_at DESC').all(email) as any[];
  } else {
    // Fallback for seamless guest demo viewing: show recent demo orders
    orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 5').all() as any[];
  }

  const enriched = orders.map((o) => ({
    ...o,
    shipping_address: JSON.parse(o.shipping_address || '{}'),
    items: db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id),
  }));

  res.json({ orders: enriched });
});

app.post('/api/orders/:id/return', (req, res) => {
  const { reason = 'Size / Craft mismatch' } = req.body || {};
  const orderIdParam = String(req.params.id);
  const ord = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderIdParam) as any;
  if (!ord) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  db.prepare("UPDATE orders SET status = 'Return Requested', return_reason = ? WHERE id = ?").run(reason, ord.id);
  res.json({ ok: true, status: 'Return Requested', return_reason: reason });
});

// ---------------- SELLER ECOSYSTEM ----------------
app.get('/api/seller/studio', requireAuth, (req: AuthedRequest, res) => {
  const brands = (db.prepare('SELECT * FROM brands WHERE owner_id = ?').all(req.user!.id) as any[]).map(parseBrand);
  if (brands.length === 0) {
    res.json({ brands: [], products: [], orders: [], campaigns: [], analytics: null });
    return;
  }

  const brandIds = brands.map((b) => b.id);
  const placeholders = brandIds.map(() => '?').join(',');

  const products = (
    db.prepare(`SELECT * FROM products WHERE brand_id IN (${placeholders}) ORDER BY created_at DESC`).all(...brandIds) as any[]
  ).map(parseProduct);

  const campaigns = db
    .prepare(`SELECT * FROM campaigns WHERE brand_id IN (${placeholders}) ORDER BY created_at DESC`)
    .all(...brandIds);

  const orderItems = db
    .prepare(
      `SELECT oi.*, o.order_number, o.customer_name, o.customer_email, o.shipping_address, o.status as order_status, o.payment_method, o.created_at as order_created_at
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE oi.brand_id IN (${placeholders})
       ORDER BY o.created_at DESC`
    )
    .all(...brandIds) as any[];

  const totalRevenue = orderItems.reduce((sum, i) => sum + i.unit_price_inr * i.quantity, 0);
  const totalViews = brands.reduce((sum, b) => sum + (b.discovery_views || 0), 0);
  const totalFollowers = brands.reduce((sum, b) => sum + (b.followers_count || 0), 0);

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
      weeklyTrend: [
        { day: 'Mon', views: Math.round(totalViews * 0.11), revenue: Math.round(totalRevenue * 0.12) },
        { day: 'Tue', views: Math.round(totalViews * 0.14), revenue: Math.round(totalRevenue * 0.15) },
        { day: 'Wed', views: Math.round(totalViews * 0.13), revenue: Math.round(totalRevenue * 0.1) },
        { day: 'Thu', views: Math.round(totalViews * 0.17), revenue: Math.round(totalRevenue * 0.2) },
        { day: 'Fri', views: Math.round(totalViews * 0.19), revenue: Math.round(totalRevenue * 0.22) },
        { day: 'Sat', views: Math.round(totalViews * 0.15), revenue: Math.round(totalRevenue * 0.13) },
        { day: 'Sun', views: Math.round(totalViews * 0.11), revenue: Math.round(totalRevenue * 0.08) },
      ],
    },
  });
});

app.post('/api/seller/onboard', requireAuth, (req: AuthedRequest, res) => {
  const {
    name,
    tagline,
    originCity,
    originState = 'India',
    founderName,
    founderQuote,
    storyBody,
    aestheticTags = ['Slow Craft'],
    valuesBadges = ['Small-Batch', 'Made in India'],
    accentColor = '#C84B31',
    firstProduct,
  } = req.body || {};

  if (!name || !tagline || !originCity) {
    res.status(400).json({ error: 'Brand name, tagline, and origin city are required.' });
    return;
  }

  // Upgrade user to seller role if needed
  db.prepare("UPDATE users SET role = 'seller' WHERE id = ?").run(req.user!.id);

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

  db.prepare(
    `INSERT INTO brands (
      id, slug, owner_id, name, tagline, origin_city, origin_state, founded_year,
      founder_name, founder_quote, story_chapters, aesthetic_tags, values_badges,
      accent_color, hero_art, followers_count, discovery_views, is_rising, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    brandId,
    slug,
    req.user!.id,
    name.trim(),
    tagline.trim(),
    originCity.trim(),
    originState.trim(),
    new Date().getFullYear(),
    founderName || req.user!.name,
    founderQuote || tagline,
    JSON.stringify(chapters),
    JSON.stringify(aestheticTags),
    JSON.stringify(valuesBadges),
    accentColor,
    'terracotta-arch',
    1,
    12,
    1,
    now
  );

  if (firstProduct?.name && firstProduct?.priceInr) {
    const prodId = `prd_${crypto.randomBytes(4).toString('hex')}`;
    const prodSlug = firstProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    db.prepare(
      `INSERT INTO products (
        id, brand_id, slug, name, subtitle, category, price_inr, compare_at_inr,
        description, why_it_exists, materials, craft_origin, variants,
        personality_tags, interest_tags, occasion_tags, art_theme,
        stock, is_featured, is_launch_drop, rating, reviews_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      prodId,
      brandId,
      prodSlug,
      firstProduct.name,
      firstProduct.subtitle || `Handcrafted in ${originCity}`,
      firstProduct.category || 'Home & Living',
      Number(firstProduct.priceInr),
      null,
      firstProduct.description || tagline,
      firstProduct.whyItExists || `Created in ${originCity} with zero mass-production shortcuts.`,
      firstProduct.materials || 'Locally sourced natural materials',
      `${originCity}, ${originState}`,
      JSON.stringify([{ name: 'Edition', options: ['Studio Standard'] }]),
      JSON.stringify(['Creative', 'Mindful', 'Minimalist']),
      JSON.stringify([firstProduct.category || 'Craft', originCity]),
      JSON.stringify(['Everyday', 'Gifting']),
      JSON.stringify({ palette: [accentColor, '#F7F4EE', '#141413'], motif: 'carafe', badge: 'NEW LAUNCH' }),
      Number(firstProduct.stock || 20),
      1,
      1,
      5.0,
      0,
      now
    );
  }

  const updatedUser: AuthUser = { ...req.user!, role: 'seller' };
  res.status(201).json({
    brandId,
    slug,
    token: signToken(updatedUser),
    user: updatedUser,
  });
});

app.post('/api/seller/products', requireAuth, (req: AuthedRequest, res) => {
  const { brandId, name, subtitle, category, priceInr, description, whyItExists, materials, stock = 20, personalityTags = ['Creative', 'Minimalist'] } =
    req.body || {};
  const brand = db.prepare('SELECT * FROM brands WHERE id = ? AND owner_id = ?').get(brandId, req.user!.id) as any;
  if (!brand) {
    res.status(403).json({ error: 'Brand not found or unauthorized' });
    return;
  }
  const prodId = `prd_${crypto.randomBytes(4).toString('hex')}`;
  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
  db.prepare(
    `INSERT INTO products (
      id, brand_id, slug, name, subtitle, category, price_inr, compare_at_inr,
      description, why_it_exists, materials, craft_origin, variants,
      personality_tags, interest_tags, occasion_tags, art_theme,
      stock, is_featured, is_launch_drop, rating, reviews_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    prodId,
    brandId,
    slug,
    name,
    subtitle || `Small-batch ${category} from ${brand.origin_city}`,
    category || 'Home & Living',
    Number(priceInr),
    null,
    description || '',
    whyItExists || '',
    materials || 'Natural regional materials',
    `${brand.origin_city}, ${brand.origin_state}`,
    JSON.stringify([{ name: 'Edition', options: ['Standard', 'Collector'] }]),
    JSON.stringify(personalityTags),
    JSON.stringify([category, brand.origin_city]),
    JSON.stringify(['Gifting', 'Daily Ritual']),
    JSON.stringify({ palette: [brand.accent_color, '#F7F4EE', '#141413'], motif: 'carafe', badge: 'STUDIO DROP' }),
    Number(stock),
    0,
    1,
    5.0,
    0,
    new Date().toISOString()
  );

  res.status(201).json({ id: prodId, slug });
});

app.patch('/api/seller/products/:id', requireAuth, (req: AuthedRequest, res) => {
  const { stock, priceInr, isLaunchDrop } = req.body || {};
  const prodId = String(req.params.id);
  const prod = db
    .prepare(
      `SELECT p.id FROM products p JOIN brands b ON p.brand_id = b.id WHERE p.id = ? AND b.owner_id = ?`
    )
    .get(prodId, req.user!.id) as any;
  if (!prod) {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  if (stock !== undefined) db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(Number(stock), prod.id);
  if (priceInr !== undefined) db.prepare('UPDATE products SET price_inr = ? WHERE id = ?').run(Number(priceInr), prod.id);
  if (isLaunchDrop !== undefined) db.prepare('UPDATE products SET is_launch_drop = ? WHERE id = ?').run(isLaunchDrop ? 1 : 0, prod.id);
  res.json({ ok: true });
});

app.patch('/api/seller/orders/:orderId/status', requireAuth, (req: AuthedRequest, res) => {
  const { status } = req.body || {};
  const allowed = ['Confirmed', 'Crafted & Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Returned'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, String(req.params.orderId));
  res.json({ ok: true, status });
});

app.post('/api/seller/campaigns', requireAuth, (req: AuthedRequest, res) => {
  const { brandId, title, subtitle, promoCode, discountPercent = 10 } = req.body || {};
  const brand = db.prepare('SELECT id FROM brands WHERE id = ? AND owner_id = ?').get(brandId, req.user!.id);
  if (!brand) {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  const id = `cmp_${crypto.randomBytes(4).toString('hex')}`;
  const endsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO campaigns (id, brand_id, title, subtitle, promo_code, discount_percent, ends_at, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`
  ).run(id, brandId, title, subtitle || 'Limited Indie Launch Drop', promoCode.toUpperCase(), Number(discountPercent), endsAt, new Date().toISOString());
  res.status(201).json({ id });
});

// Serve built frontend in production
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`MERÉ API & Marketplace Server listening on http://localhost:${PORT}`);
});

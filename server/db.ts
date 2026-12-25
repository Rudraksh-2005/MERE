import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';
import path from 'path';
import fs from 'fs';

const DATABASE_URL = process.env.DATABASE_URL?.trim();
export const dbDriver: 'postgres' | 'sqlite' = DATABASE_URL ? 'postgres' : 'sqlite';

let pgPool: Pool | null = null;
let sqliteDb: DatabaseSync | null = null;

if (dbDriver === 'postgres') {
  pgPool = new Pool({
    connectionString: DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
  });
} else {
  const dataDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  sqliteDb = new DatabaseSync(path.join(dataDir, 'mere.sqlite'));
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
}

function toPgPlaceholders(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

export async function queryAll<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (dbDriver === 'postgres' && pgPool) {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return res.rows as T[];
  }
  return sqliteDb!.prepare(sql).all(...params) as unknown as T[];
}

export async function queryOne<T = any>(sql: string, params: any[] = []): Promise<T | undefined> {
  const rows = await queryAll<T>(sql, params);
  return rows[0];
}

export async function execute(sql: string, params: any[] = []): Promise<{ changes: number }> {
  if (dbDriver === 'postgres' && pgPool) {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return { changes: res.rowCount ?? 0 };
  }
  const info = sqliteDb!.prepare(sql).run(...params);
  return { changes: Number(info.changes ?? 0) };
}

export async function execDDL(sql: string): Promise<void> {
  if (dbDriver === 'postgres' && pgPool) {
    await pgPool.query(sql);
  } else {
    sqliteDb!.exec(sql);
  }
}

export async function initSchema() {
  await execDDL(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('shopper', 'seller', 'admin')),
      city TEXT DEFAULT 'Bengaluru',
      interests TEXT DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS brands (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      origin_city TEXT NOT NULL,
      origin_state TEXT NOT NULL,
      region TEXT DEFAULT 'West India',
      craft_tradition TEXT DEFAULT 'Contemporary Studio Craft',
      founded_year INTEGER NOT NULL,
      founder_name TEXT NOT NULL,
      founder_quote TEXT NOT NULL,
      story_chapters TEXT NOT NULL,
      aesthetic_tags TEXT NOT NULL,
      values_badges TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      hero_art TEXT NOT NULL,
      image_url TEXT,
      verification_status TEXT DEFAULT 'verified' CHECK(verification_status IN ('pending', 'verified', 'rejected')),
      followers_count INTEGER DEFAULT 0,
      discovery_views INTEGER DEFAULT 0,
      is_rising INTEGER DEFAULT 1,
      is_hidden_gem INTEGER DEFAULT 0,
      is_new_noticed INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      category TEXT NOT NULL,
      price_inr INTEGER NOT NULL,
      compare_at_inr INTEGER,
      description TEXT NOT NULL,
      why_it_exists TEXT NOT NULL,
      materials TEXT NOT NULL,
      craft_origin TEXT NOT NULL,
      craft_tags TEXT DEFAULT '[]',
      variants TEXT NOT NULL,
      personality_tags TEXT NOT NULL,
      interest_tags TEXT NOT NULL,
      occasion_tags TEXT NOT NULL,
      art_theme TEXT NOT NULL,
      image_url TEXT,
      stock INTEGER DEFAULT 25,
      is_featured INTEGER DEFAULT 0,
      is_launch_drop INTEGER DEFAULT 0,
      is_weekly_drop INTEGER DEFAULT 0,
      rating REAL DEFAULT 4.8,
      reviews_count INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (brand_id) REFERENCES brands(id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      user_id TEXT,
      author_name TEXT NOT NULL,
      author_city TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      verified_purchase INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      promo_code TEXT NOT NULL,
      discount_percent INTEGER NOT NULL,
      ends_at TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      created_at TEXT NOT NULL,
      FOREIGN KEY (brand_id) REFERENCES brands(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      razorpay_order_id TEXT,
      razorpay_payment_id TEXT,
      promo_code TEXT,
      discount_inr INTEGER DEFAULT 0,
      shipping_inr INTEGER DEFAULT 0,
      total_inr INTEGER NOT NULL,
      status TEXT NOT NULL,
      refund_status TEXT DEFAULT 'none',
      refund_amount_inr INTEGER DEFAULT 0,
      tracking_partner TEXT NOT NULL,
      tracking_id TEXT NOT NULL,
      return_reason TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      brand_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      brand_name TEXT NOT NULL,
      variant TEXT,
      quantity INTEGER NOT NULL,
      unit_price_inr INTEGER NOT NULL,
      item_status TEXT DEFAULT 'Confirmed',
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );

    CREATE TABLE IF NOT EXISTS brand_follows (
      user_id TEXT NOT NULL,
      brand_id TEXT NOT NULL,
      PRIMARY KEY (user_id, brand_id)
    );

    CREATE TABLE IF NOT EXISTS brand_events (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (brand_id) REFERENCES brands(id)
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      curator_name TEXT NOT NULL,
      curator_city TEXT NOT NULL,
      description TEXT NOT NULL,
      mood_tag TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collection_items (
      collection_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      PRIMARY KEY (collection_id, product_id),
      FOREIGN KEY (collection_id) REFERENCES collections(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS commission_policies (
      id TEXT PRIMARY KEY,
      category TEXT UNIQUE NOT NULL,
      rate_percent REAL NOT NULL,
      intro_rate_percent REAL NOT NULL,
      active INTEGER DEFAULT 1,
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_role TEXT,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      metadata TEXT DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      entity_id TEXT,
      session_hash TEXT,
      metadata TEXT DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      user_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);

  // Safe idempotent column additions (preserves existing data on upgrades)
  const addColumnSafe = async (table: string, colDef: string) => {
    try {
      if (dbDriver === 'postgres') {
        await execDDL(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${colDef};`);
      } else {
        await execDDL(`ALTER TABLE ${table} ADD COLUMN ${colDef};`);
      }
    } catch {
      // column already exists in SQLite
    }
  };

  await addColumnSafe('orders', 'idempotency_key TEXT');
  await addColumnSafe('orders', 'commission_rate REAL DEFAULT 10');
  await addColumnSafe('orders', 'commission_inr INTEGER DEFAULT 0');
  await addColumnSafe('orders', 'gateway_fee_inr INTEGER DEFAULT 0');
  await addColumnSafe('orders', 'seller_earnings_inr INTEGER DEFAULT 0');
  await addColumnSafe('orders', 'is_simulated_payment INTEGER DEFAULT 0');
  await addColumnSafe('orders', 'is_simulated_tracking INTEGER DEFAULT 0');

  await addColumnSafe('order_items', 'commission_rate REAL DEFAULT 10');
  await addColumnSafe('order_items', 'commission_inr INTEGER DEFAULT 0');
  await addColumnSafe('order_items', 'seller_earnings_inr INTEGER DEFAULT 0');

  // Performance indexes
  await execDDL(`CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);`);
  await execDDL(`CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);`);
  await execDDL(`CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);`);
  await execDDL(`CREATE INDEX IF NOT EXISTS idx_order_items_brand ON order_items(brand_id);`);
  await execDDL(`CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);`);
  await execDDL(`CREATE INDEX IF NOT EXISTS idx_orders_idempotency ON orders(idempotency_key);`);
  await execDDL(`CREATE INDEX IF NOT EXISTS idx_brand_events_brand ON brand_events(brand_id);`);
  await execDDL(`CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);`);

  // Seed default commission policy rows (10% standard, 5% intro rate) if empty
  const existingPolicies = await queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM commission_policies');
  if (!existingPolicies || Number(existingPolicies.cnt) === 0) {
    const now = new Date().toISOString();
    const defaults: Array<[string, string, number, number, string]> = [
      ['pol_default', 'Default', 10, 5, 'Standard MERÉ commission on net product subtotal (excludes shipping & refunded orders).'],
      ['pol_home', 'Home & Living', 10, 5, 'Ceramics, stoneware, and living objects.'],
      ['pol_apparel', 'Apparel & Textile', 12, 6, 'Handloom, Ahimsa silk, and independent workwear.'],
      ['pol_skincare', 'Botanical Skincare', 10, 5, 'Small-batch skincare & wellness.'],
      ['pol_tech', 'Craft Tech', 8, 4, 'Hardware & studio instruments.'],
      ['pol_pantry', 'Artisanal Pantry', 10, 5, 'Micro-season honey, spices & pantry goods.'],
    ];
    for (const [id, category, rate, intro, notes] of defaults) {
      await execute(
        `INSERT INTO commission_policies (id, category, rate_percent, intro_rate_percent, active, notes, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, ?)`,
        [id, category, rate, intro, notes, now]
      );
    }
  }
}

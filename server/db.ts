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
  `);
}

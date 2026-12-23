import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'mere.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('shopper', 'seller')),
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
      founded_year INTEGER NOT NULL,
      founder_name TEXT NOT NULL,
      founder_quote TEXT NOT NULL,
      story_chapters TEXT NOT NULL,
      aesthetic_tags TEXT NOT NULL,
      values_badges TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      hero_art TEXT NOT NULL,
      followers_count INTEGER DEFAULT 0,
      discovery_views INTEGER DEFAULT 0,
      is_rising INTEGER DEFAULT 1,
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
      variants TEXT NOT NULL,
      personality_tags TEXT NOT NULL,
      interest_tags TEXT NOT NULL,
      occasion_tags TEXT NOT NULL,
      art_theme TEXT NOT NULL,
      stock INTEGER DEFAULT 25,
      is_featured INTEGER DEFAULT 0,
      is_launch_drop INTEGER DEFAULT 0,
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
      verified_purchase INTEGER DEFAULT 1,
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
      promo_code TEXT,
      discount_inr INTEGER DEFAULT 0,
      shipping_inr INTEGER DEFAULT 0,
      total_inr INTEGER NOT NULL,
      status TEXT NOT NULL,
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
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );

    CREATE TABLE IF NOT EXISTS brand_follows (
      user_id TEXT NOT NULL,
      brand_id TEXT NOT NULL,
      PRIMARY KEY (user_id, brand_id)
    );
  `);
}

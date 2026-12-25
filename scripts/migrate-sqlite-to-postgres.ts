import 'dotenv/config';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';
import path from 'path';
import fs from 'fs';

const DATABASE_URL = process.env.DATABASE_URL?.trim();
if (!DATABASE_URL) {
  console.error('ERROR: Set DATABASE_URL in .env before running migrate:pg.');
  process.exit(1);
}

const sqlitePath = path.resolve(process.cwd(), 'data', 'mere.sqlite');
if (!fs.existsSync(sqlitePath)) {
  console.error(`ERROR: SQLite file not found at ${sqlitePath}`);
  process.exit(1);
}

const TABLES = [
  'users', 'brands', 'products', 'orders', 'order_items', 'reviews',
  'campaigns', 'brand_follows', 'brand_events', 'collections',
  'collection_items', 'commission_policies', 'audit_logs', 'analytics_events', 'wishlist_items',
];

async function migrate() {
  const sqlite = new DatabaseSync(sqlitePath);
  const pg = new Pool({
    connectionString: DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
  });

  console.log('Starting SAFE SQLite -> PostgreSQL migration (source SQLite will NOT be modified or deleted).');
  let allMatch = true;

  for (const table of TABLES) {
    let rows: Record<string, any>[] = [];
    try {
      rows = sqlite.prepare(`SELECT * FROM ${table}`).all() as unknown as Record<string, any>[];
    } catch {
      console.log(`Skipping absent SQLite table: ${table}`);
      continue;
    }

    for (const row of rows) {
      const cols = Object.keys(row);
      const placeholders = cols.map((_, i) => `$${i + 1}`).join(',');
      const values = cols.map((c) => row[c]);
      await pg.query(
        `INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
        values
      );
    }

    const pgRes = await pg.query(`SELECT COUNT(*)::int as cnt FROM ${table}`);
    const pgCount = pgRes.rows[0]?.cnt ?? 0;
    const match = pgCount >= rows.length;
    if (!match) allMatch = false;
    console.log(`[${match ? 'OK' : 'WARN'}] ${table}: sqlite=${rows.length}, postgres=${pgCount}`);
  }

  await pg.end();
  if (!allMatch) {
    console.error('Migration finished with count warnings. Review before switching DATABASE_URL.');
    process.exit(1);
  }
  console.log('Migration verified! You may now point production DATABASE_URL to PostgreSQL.');
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

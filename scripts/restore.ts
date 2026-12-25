import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { initSchema, execute, queryOne, dbDriver } from '../server/db';

async function runRestore() {
  const inputFile = process.argv[2];
  if (!inputFile || !fs.existsSync(inputFile)) {
    console.error('Usage: npm run restore -- <path-to-mere-backup.json>');
    process.exit(1);
  }

  const raw = fs.readFileSync(inputFile, 'utf8');
  const checksumPath = inputFile.replace(/\.json$/, '.sha256.txt');
  if (fs.existsSync(checksumPath)) {
    const expected = fs.readFileSync(checksumPath, 'utf8').trim().split(/\s+/)[0];
    const actual = crypto.createHash('sha256').update(raw).digest('hex');
    if (expected !== actual) {
      throw new Error(`Checksum mismatch! Expected ${expected}, got ${actual}`);
    }
    console.log('Checksum verified OK:', actual);
  }

  const parsed = JSON.parse(raw) as { data: Record<string, any[]>; counts?: Record<string, number> };
  await initSchema();

  const order = [
    'users', 'brands', 'products', 'orders', 'order_items', 'reviews',
    'campaigns', 'brand_follows', 'brand_events', 'collections',
    'collection_items', 'commission_policies', 'audit_logs', 'analytics_events', 'wishlist_items',
  ];

  for (const table of order) {
    const rows = parsed.data[table] || [];
    for (const row of rows) {
      const cols = Object.keys(row);
      const placeholders = cols.map(() => '?').join(',');
      const values = cols.map((c) => row[c]);
      const sql =
        dbDriver === 'postgres'
          ? `INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`
          : `INSERT OR IGNORE INTO ${table} (${cols.join(',')}) VALUES (${placeholders})`;
      await execute(sql, values);
    }
    const dbCount = await queryOne<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM ${table}`);
    console.log(`RESTORED ${table}: backup=${rows.length}, db_now=${dbCount?.cnt ?? 0}`);
  }

  console.log(`Restore from ${path.basename(inputFile)} completed cleanly.`);
}

runRestore().catch((err) => {
  console.error('Restore failed:', err);
  process.exit(1);
});

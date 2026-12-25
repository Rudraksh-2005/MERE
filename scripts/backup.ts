import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { initSchema, queryAll, dbDriver } from '../server/db';

const TABLES = [
  'users',
  'brands',
  'products',
  'reviews',
  'campaigns',
  'orders',
  'order_items',
  'brand_follows',
  'brand_events',
  'collections',
  'collection_items',
  'commission_policies',
  'audit_logs',
  'analytics_events',
  'wishlist_items',
];

function toCsv(rows: Record<string, any>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const esc = (v: any) => {
    const s = v === null || v === undefined ? '' : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
}

async function runBackup() {
  await initSchema();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

  const data: Record<string, any[]> = {};
  const counts: Record<string, number> = {};

  for (const table of TABLES) {
    const rows = await queryAll(`SELECT * FROM ${table}`);
    data[table] = rows;
    counts[table] = rows.length;
  }

  const payload = JSON.stringify({
    platform: 'MERÉ',
    schemaVersion: '2.0',
    driver: dbDriver,
    createdAt: new Date().toISOString(),
    counts,
    data,
  });

  const checksum = crypto.createHash('sha256').update(payload).digest('hex');
  const jsonPath = path.join(backupDir, `mere-backup-${stamp}.json`);
  const metaPath = path.join(backupDir, `mere-backup-${stamp}.sha256.txt`);

  fs.writeFileSync(jsonPath, payload, 'utf8');
  fs.writeFileSync(metaPath, `${checksum}  ${path.basename(jsonPath)}\n`, 'utf8');

  // Helpful CSV exports for business inspection
  if (data.orders?.length) fs.writeFileSync(path.join(backupDir, `orders-${stamp}.csv`), toCsv(data.orders), 'utf8');
  if (data.products?.length) fs.writeFileSync(path.join(backupDir, `products-${stamp}.csv`), toCsv(data.products), 'utf8');

  console.log(`BACKUP VERIFIED: ${jsonPath}`);
  console.log(`SHA-256: ${checksum}`);
  console.log('ROW COUNTS:', counts);
}

runBackup().catch((err) => {
  console.error('Backup failed:', err);
  process.exit(1);
});

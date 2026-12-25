# MERÉ — Backup & Disaster Recovery Runbook

> **Important:** GitHub backs up your **source code only**. It does **not** back up customer accounts, orders, products, reviews, commission records, or uploaded product photos. Free hosting tiers do **not** guarantee automatic backups or SLAs.

## 1. What Is Backed Up
Running `npm run backup` exports all 15 marketplace tables to `backups/`:
- `users`, `brands`, `products`, `reviews`, `campaigns`
- `orders`, `order_items` (including commission, gateway fees, refunds, payment refs)
- `brand_follows`, `brand_events`, `collections`, `collection_items`
- `commission_policies`, `audit_logs`, `analytics_events`, `wishlist_items`
- Plus human-readable `orders-<timestamp>.csv` and `products-<timestamp>.csv`
- Plus a `mere-backup-<timestamp>.sha256.txt` integrity checksum.

Media backups: When using **Cloudinary Free**, product images live outside the app container. Periodically export your `mere-marketplace` folder from the Cloudinary Media Library to offline storage / Google Drive.

## 2. Backup Frequency & Storage (Zero-Budget)
- **Daily** (once live orders start): Run `npm run backup` or download via **Admin Console → Export JSON Backup**.
- **Where to store**: Copy the timestamped `.json` + `.sha256.txt` files to **separate** storage (e.g., encrypted Google Drive / external drive). Never commit `backups/` to GitHub.
- **Retention**: Keep 7 daily + 4 weekly + 3 monthly snapshots.

## 3. How to Restore & Verify
```bash
npm run restore -- backups/mere-backup-<timestamp>.json
```
- Automatically verifies the SHA-256 checksum if the `.sha256.txt` file is present.
- Uses idempotent `ON CONFLICT DO NOTHING` (PostgreSQL) / `INSERT OR IGNORE` (SQLite).
- Prints `backup=<n>, db_now=<n>` for every table so you can verify zero missing rows.

## 4. Migrating Local SQLite → PostgreSQL (Supabase / Neon)
```bash
DATABASE_URL="postgresql://..." npm run migrate:pg
```
- Reads local `data/mere.sqlite` **without modifying or deleting it**.
- Verifies destination PostgreSQL row counts match source counts before switching production `DATABASE_URL`.

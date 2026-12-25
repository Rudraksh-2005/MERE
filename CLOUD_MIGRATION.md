# MERÉ — Zero-Budget Deployment & Future AWS Cloud Migration Guide

## Stage 1: Zero-Budget Launch Stack (₹0 / month)
| Layer | Service | Key Free-Tier Constraints |
|---|---|---|
| Source & CI | GitHub | Public/private repo, GitHub Actions free minutes |
| App Hosting | Render Free Web Service (`render.yaml`) | Sleeps after 15 min idle, ephemeral local disk |
| Database | Supabase Free PostgreSQL (or Neon Free) | Pause on inactivity (Supabase), connection & storage caps |
| Media Storage | Cloudinary Free | Monthly credit/bandwidth limits — required because Render disk is ephemeral |
| Payments | Razorpay (Test → Live) | Standard per-transaction fee only (no monthly fee) |
| Shipping | Shiprocket | Pay-per-shipment (no monthly fee) |

## Stage 2: Future AWS Migration (When Revenue Justifies It)
Because MERÉ is built as a **stateless modular monolith** with clean abstractions:
- **Compute**: Deploy existing `Dockerfile` to **AWS ECS Fargate** behind an **Application Load Balancer (ALB)** with HTTPS (ACM).
- **Database**: Point `DATABASE_URL` to **Amazon RDS PostgreSQL Multi-AZ** and run `npm run migrate:pg`.
- **Media**: Swap `server/services/storage.ts` to **Amazon S3 + CloudFront CDN**.
- **Caching & Jobs**: Add **ElastiCache (Redis)** for catalog caching and **SQS** for email/webhook background queues.
- **Observability & Backups**: **CloudWatch** logs/alarms + **AWS Backup** automated RDS snapshots.

## Rollback Strategy
1. Keep the previous Docker image tag and database snapshot before every release.
2. Schema changes in `server/db.ts` are strictly additive (`ADD COLUMN IF NOT EXISTS`).
3. Verify `/api/health` (`dbDriver`, `ok: true`) immediately after deploying.

# Infrastructure Free-Tier Limits & Cost Controls

This document tracks all external infrastructure providers, their free-tier quotas, hard limits, failure modes, backup/recovery procedures, and commercial upgrade/migration paths for the **Hotel Booking Engine SaaS** (including the **Hotel Baidyanatham Inn** pilot).

> [!IMPORTANT]
> **Zero-Budget Rule:** Target infrastructure subscription expenditure is **₹0/month** during development and the controlled pilot. Never assume free tiers are unlimited or permanent. Monitor usage before scaling.

---

## 1. Provider Quota & Limit Matrix

### 1.1 Cloudflare Workers & Pages (API + Frontend Hosting)
- **Free-Tier Quota:**
  - Workers: 100,000 requests/day, 10 ms CPU time per invocation.
  - Pages: Unlimited static requests, 500 builds/month.
  - Cron Triggers: Up to 5 cron triggers per account (free).
- **Usage Measurement:** Cloudflare Dashboard -> Workers & Pages -> Metrics (Requests, CPU time, Errors).
- **Hard Limits:** 100,000 req/day on Workers Free; 10 ms CPU/invocation.
- **Behaviour When Quota Exhausted:** Requests beyond 100,000/day return HTTP `429` / `1027` error until the daily UTC reset.
- **Data Retention:** Logs are ephemeral in free tier (real-time tailing only unless shipped).
- **Backup & Recovery:** Source code and `wrangler.toml` in GitHub; redeployable in <2 minutes.
- **Upgrade Price / Link:** Workers Paid starts at \$5/month (10M requests included) — [Cloudflare Workers Pricing](https://developers.cloudflare.com/workers/platform/pricing/).
- **Migration Alternative:** Hono API is standard Fetch/TypeScript and can be deployed to Node.js, Bun, Deno, Fly.io, Railway, or AWS Lambda with zero business-logic changes.

### 1.2 Neon PostgreSQL (Cloud Dev / Pilot Database)
- **Free-Tier Quota:**
  - Storage: 0.5 GB per project.
  - Compute: 191.9 compute hours/month (0.25 vCPU).
  - Branches: Up to 10 branches.
- **Usage Measurement:** Neon Console -> Project Dashboard -> Usage (Storage, Compute Hours, Written Data).
- **Hard Limits:** 0.5 GB storage; 191.9 compute hours/month.
- **Behaviour When Quota Exhausted:** Compute suspends when monthly compute hours are exhausted; writes fail if storage hits 0.5 GB.
- **Data Retention:** Point-in-time restore (PITR) limited to 24 hours on Free tier.
- **Backup & Recovery:** Scheduled `pg_dump` via GitHub Actions / local script to encrypted backup storage; SQL migrations under source control in `packages/db/drizzle`.
- **Upgrade Price / Link:** Neon Launch starts at \$19/month — [Neon Pricing](https://neon.tech/pricing).
- **Migration Alternative:** Standard PostgreSQL 16+. Can migrate via `pg_dump`/`pg_restore` to Supabase, AWS RDS, Google Cloud SQL, or self-hosted Docker PostgreSQL.

### 1.3 Cloudflare R2 (Object Storage — Hotel Photos & Assets)
- **Free-Tier Quota:**
  - Storage: 10 GB/month.
  - Class A Operations (writes/lists): 1,000,000/month.
  - Class B Operations (reads): 10,000,000/month.
  - Egress: **\$0 (Free)**.
- **Usage Measurement:** Cloudflare Dashboard -> R2 -> Overview & Bucket Metrics.
- **Hard Limits:** Free tier stops at 10 GB / 1M Class A / 10M Class B (requires payment method on file for overages; set bucket/upload size caps in API).
- **Behaviour When Quota Exhausted:** Overages billed if card attached, or blocked if capped.
- **Data Retention:** Durable object storage; no automatic versioning on free setup unless enabled.
- **Backup & Recovery:** Periodic sync via `rclone` or S3-compatible CLI to local/secondary storage.
- **Upgrade Price / Link:** \$0.015/GB-month after 10 GB — [Cloudflare R2 Pricing](https://developers.cloudflare.com/r2/pricing/).
- **Migration Alternative:** S3-compatible interface (`StorageProvider` abstraction). Swap to AWS S3, Backblaze B2, MinIO, or GCS S3-interop.

### 1.4 Resend (Transactional Email)
- **Free-Tier Quota:**
  - 3,000 emails/month, 100 emails/day.
  - 1 custom domain.
- **Usage Measurement:** Resend Dashboard -> Emails & Usage.
- **Hard Limits:** 100 emails/day hard cap; 3,000/month.
- **Behaviour When Quota Exhausted:** API returns `429 Too Many Requests` / quota exceeded; booking still succeeds, email job is marked `failed_retryable` in DB.
- **Data Retention:** Email logs retained for 3 days on Free tier.
- **Backup & Recovery:** All email payloads/statuses persisted in `notification_jobs` table in PostgreSQL for manual/automated retry.
- **Upgrade Price / Link:** Pro starts at \$20/month (50,000 emails) — [Resend Pricing](https://resend.com/pricing).
- **Migration Alternative:** `EmailProvider` abstraction. Swap to Postmark, AWS SES, Mailgun, or SMTP (Mailpit locally).

### 1.5 Razorpay (Payment Gateway)
- **Free-Tier Quota:**
  - Sandbox / Test Mode: Free, unlimited test transactions.
  - Live Pilot: ₹0/month subscription; standard per-transaction MDR (~2% + GST) paid by Hotel Baidyanatham Inn's merchant account.
- **Usage Measurement:** Razorpay Dashboard -> Transactions & Webhooks.
- **Hard Limits:** Test mode only in dev; live keys strictly restricted to pilot/production environment variables.
- **Behaviour When Quota Exhausted:** N/A (pay-per-transaction).
- **Backup & Recovery:** All payment intents, webhook events, and idempotency keys persisted in PostgreSQL `payments` and `payment_events` tables.

---

## 2. Usage Monitoring Checklist

Track these metrics weekly during the Hotel Baidyanatham Inn pilot:

| Metric | Target Alert Threshold | Where to Check |
| :--- | :--- | :--- |
| **API Invocations** | > 70,000 / day (70% of 100k) | Cloudflare Workers Analytics |
| **Database Compute** | > 135 hours / month (70% of 191.9h) | Neon Console |
| **Database Storage** | > 350 MB (70% of 500 MB) | Neon Console |
| **Email Count** | > 70 / day or > 2,100 / month | Resend Dashboard + `notification_jobs` table |
| **Object Storage** | > 7 GB (70% of 10 GB) | Cloudflare R2 Dashboard |
| **Storage Operations** | > 700k Class A or 7M Class B / month | Cloudflare R2 Dashboard |
| **Bandwidth** | Monitor Pages & R2 egress | Cloudflare Analytics |
| **Background Jobs** | Failed/pending jobs > 10 | `background_jobs` table / `/api/health/metrics` |

---

## 3. Pilot Operational Safeguards

1. **No Uptime SLA:** Free-tier infrastructure does not carry a commercial uptime SLA.
2. **Manual Booking Fallback:** Hotel Baidyanatham Inn front desk maintains a manual register/spreadsheet fallback if cloud services experience downtime.
3. **Never Silently Exceed Budget:** API enforces upload size limits, rate limits, and logs structured usage metrics.

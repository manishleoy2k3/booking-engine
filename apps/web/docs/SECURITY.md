# Payment & Security Architecture

- **Per-Property Merchant Accounts**: Each hotel connects its own Razorpay `key_id`, `key_secret`, and `webhook_secret` stored encrypted at rest with AES-256-GCM (`ENCRYPTION_KEY`).
- **Authoritative Pricing**: All amounts are computed on the backend in integer minor units (`paise`).
- **Webhook Verification**: `/api/v1/webhooks/razorpay` verifies `x-razorpay-signature` via timing-safe HMAC-SHA256 and deduplicates `x-razorpay-event-id` via `WebhookEvent.eventId`.
- **Tenant Isolation**: Every tenant/property route resolves access server-side via `resolveTenantAccess` and is backed by PostgreSQL RLS (`prisma/rls.sql`).

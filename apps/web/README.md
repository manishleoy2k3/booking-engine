# HotelFlow — Multi-Tenant Hotel Booking Engine SaaS

## Quick Start
1. Copy `apps/web/.env.example` to `apps/web/.env` and configure `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `ENCRYPTION_KEY`.
2. Run `npx prisma generate && npx prisma migrate dev && npm run db:seed`.
3. Start the dev server: `npm run dev`.

## Key Routes
- `/` — Landing & quick links
- `/admin` — Platform Super Admin
- `/onboarding` — 4-step Hotel Onboarding Wizard
- `/dashboard/[propertySlug]` — Hotel Admin Dashboard
- `/book/[propertySlug]` — Hosted Guest Booking Page
- `/widget.js` — Embeddable JavaScript Widget

# HotelFlow — Multi-Tenant Hotel Booking Engine SaaS

An independent, commercial multi-tenant Hotel Booking Engine SaaS with room inventory management, date-wise availability & rate management, per-property payment gateway integration (Razorpay), and an embeddable booking widget.

## Architecture

- **Web & API (`apps/web`)**: Next.js App Router, React, TypeScript, Tailwind CSS, Prisma ORM, PostgreSQL (with Row-Level Security), Supabase Auth, and Razorpay adapter.
- **Embeddable Widget**: Lightweight `/widget.js` script and hosted booking page (`/book/[propertySlug]`).
- **Admin & Onboarding**: Platform Super Admin (`/admin`), Hotel Onboarding Wizard (`/onboarding`), and Hotel Admin Dashboard (`/dashboard/[propertySlug]`).

## Getting Started

1. Copy `apps/web/.env.example` to `apps/web/.env` and configure your environment variables (`DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ENCRYPTION_KEY`, etc.).
2. Generate Prisma client, run migrations, and seed initial data (including pilot customer **Hotel Baidyanatham Inn, Deoghar**):
   ```bash
   cd apps/web
   npx prisma generate
   npx prisma migrate dev
   npm run db:seed
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Verification

```bash
cd apps/web
npm run typecheck
npm run test
```

## Documentation

- [apps/web/README.md](apps/web/README.md)
- [apps/web/docs/SECURITY.md](apps/web/docs/SECURITY.md)
- [apps/web/docs/WIDGET_INTEGRATION.md](apps/web/docs/WIDGET_INTEGRATION.md)

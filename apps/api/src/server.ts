import { serve } from '@hono/node-server';
import { createDb } from '@booking/db';
import { createApp, type AppEnv } from './app.js';

const env: AppEnv = {
  DATABASE_URL:
    process.env.DATABASE_URL ??
    'postgresql://booking:booking_dev_password@localhost:5432/booking_engine',
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET ?? 'rzp_webhook_secret_placeholder',
  EMAIL_PROVIDER: process.env.EMAIL_PROVIDER ?? 'mailpit',
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM ?? 'reservations@baidyanatham.local',
};

const db = createDb(env.DATABASE_URL);
const app = createApp(
  () => db,
  () => env
);

const port = Number(process.env.PORT ?? 8787);
console.log(`Booking Engine API listening on http://localhost:${port}`);
serve({ fetch: app.fetch, port });

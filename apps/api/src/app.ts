import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Database } from '@booking/db';
import { createHealthRoutes } from './routes/health.js';
import { createInventoryRoutes } from './routes/inventory.js';
import { createBookingRoutes } from './routes/bookings.js';
import { createJobRoutes } from './routes/jobs.js';
import { createPropertyRoutes } from './routes/properties.js';
import { logStructured } from './lib/logger.js';

export interface AppEnv {
  DATABASE_URL: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  EMAIL_PROVIDER?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
}

export function createApp(getDb: () => Database, getEnv: () => AppEnv) {
  const app = new Hono();

  app.use('*', cors());
  app.use('*', async (c, next) => {
    const start = Date.now();
    await next();
    logStructured('info', 'HTTP request', {
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - start,
    });
  });

  app.get('/', (c) =>
    c.json({
      service: 'booking-engine-api',
      status: 'ok',
      endpoints: [
        '/api/health',
        '/api/health/metrics',
        '/api/inventory/availability',
        '/api/bookings',
        '/api/jobs/process',
      ],
    })
  );

  app.route('/api/health', createHealthRoutes(getDb));
  app.route('/api/properties', createPropertyRoutes(getDb));
  app.route('/api/inventory', createInventoryRoutes(getDb));
  app.route('/api/bookings', createBookingRoutes(getDb, getEnv));
  app.route('/api/jobs', createJobRoutes(getDb, getEnv));

  return app;
}

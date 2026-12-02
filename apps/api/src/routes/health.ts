import { Hono } from 'hono';
import { sql } from 'drizzle-orm';
import type { Database } from '@booking/db';

export function createHealthRoutes(getDb: () => Database) {
  const app = new Hono();

  app.get('/', async (c) => {
    try {
      const db = getDb();
      await db.execute(sql`SELECT 1`);
      return c.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
    } catch (err) {
      return c.json(
        {
          status: 'degraded',
          database: 'error',
          error: err instanceof Error ? err.message : 'Unknown error',
        },
        503
      );
    }
  });

  app.get('/metrics', async (c) => {
    const db = getDb();
    const [bookingsCount] = await db.execute(sql`SELECT count(*)::int AS count FROM bookings`);
    const [jobsCount] = await db.execute(
      sql`SELECT status, count(*)::int AS count FROM background_jobs GROUP BY status`
    );
    return c.json({
      service: 'booking-engine-api',
      bookingsTotal: bookingsCount?.count ?? 0,
      backgroundJobs: jobsCount ?? [],
      timestamp: new Date().toISOString(),
    });
  });

  return app;
}

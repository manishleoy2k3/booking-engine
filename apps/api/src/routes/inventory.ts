import { Hono } from 'hono';
import { z } from 'zod';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import {
  dailyInventory,
  integrationEvents,
  properties,
  roomCategories,
  ratePlans,
  type Database,
} from '@booking/db';

const sync365Schema = z.object({
  propertyId: z.string().uuid(),
  roomCategoryId: z.string().uuid(),
  ratePlanId: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().int().min(1).max(365),
  availableCount: z.number().int().min(0),
  ratePaise: z.number().int().min(100),
  minStay: z.number().int().min(1).default(1),
  maxStay: z.number().int().min(1).default(30),
  stopSell: z.boolean().default(false),
});

const deltaUpdateSchema = z.object({
  propertyId: z.string().uuid(),
  updates: z
    .array(
      z.object({
        roomCategoryId: z.string().uuid(),
        ratePlanId: z.string().uuid(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        availableCount: z.number().int().min(0).optional(),
        ratePaise: z.number().int().min(100).optional(),
        stopSell: z.boolean().optional(),
        closedToArrival: z.boolean().optional(),
        closedToDeparture: z.boolean().optional(),
        minStay: z.number().int().min(1).optional(),
      })
    )
    .min(1)
    .max(365),
});

export function createInventoryRoutes(getDb: () => Database) {
  const app = new Hono();

  // Public pull availability endpoint (used by Widget & Admin)
  app.get('/availability', async (c) => {
    const propertySlug = c.req.query('propertySlug') ?? 'hotel-baidyanatham-inn';
    const checkIn = c.req.query('checkIn');
    const checkOut = c.req.query('checkOut');

    if (!checkIn || !checkOut) {
      return c.json({ error: 'checkIn and checkOut query parameters are required' }, 400);
    }

    const db = getDb();
    const [property] = await db
      .select()
      .from(properties)
      .where(eq(properties.slug, propertySlug))
      .limit(1);

    if (!property) {
      return c.json({ error: 'Property not found' }, 404);
    }

    const rooms = await db
      .select()
      .from(roomCategories)
      .where(and(eq(roomCategories.propertyId, property.id), eq(roomCategories.isActive, true)));

    const plans = await db
      .select()
      .from(ratePlans)
      .where(and(eq(ratePlans.propertyId, property.id), eq(ratePlans.isActive, true)));

    const inv = await db
      .select()
      .from(dailyInventory)
      .where(
        and(
          eq(dailyInventory.propertyId, property.id),
          gte(dailyInventory.date, checkIn),
          lte(dailyInventory.date, checkOut)
        )
      );

    return c.json({ property, rooms, ratePlans: plans, inventory: inv });
  });

  // STAAH-inspired 365-day initial inventory synchronization
  app.post('/sync-365', async (c) => {
    const body = await c.req.json();
    const parsed = sync365Schema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
    }

    const data = parsed.data;
    const db = getDb();
    const start = new Date(`${data.startDate}T00:00:00Z`);
    const rows: Array<typeof dailyInventory.$inferInsert> = [];

    for (let i = 0; i < data.days; i++) {
      const d = new Date(start);
      d.setUTCDate(start.getUTCDate() + i);
      rows.push({
        propertyId: data.propertyId,
        roomCategoryId: data.roomCategoryId,
        ratePlanId: data.ratePlanId,
        date: d.toISOString().slice(0, 10),
        availableCount: data.availableCount,
        ratePaise: data.ratePaise,
        minStay: data.minStay,
        maxStay: data.maxStay,
        stopSell: data.stopSell,
      });
    }

    await db
      .insert(dailyInventory)
      .values(rows)
      .onConflictDoUpdate({
        target: [
          dailyInventory.roomCategoryId,
          dailyInventory.ratePlanId,
          dailyInventory.date,
        ],
        set: {
          availableCount: sql`excluded.available_count`,
          ratePaise: sql`excluded.rate_paise`,
          minStay: sql`excluded.min_stay`,
          maxStay: sql`excluded.max_stay`,
          stopSell: sql`excluded.stop_sell`,
          updatedAt: new Date(),
        },
      });

    await db.insert(integrationEvents).values({
      propertyId: data.propertyId,
      direction: 'push',
      eventType: 'inventory_sync_365',
      status: 'success',
      payload: { days: data.days, startDate: data.startDate, roomCategoryId: data.roomCategoryId },
    });

    return c.json({ syncedDays: rows.length, status: 'success' });
  });

  // STAAH-inspired delta update processing
  app.post('/delta', async (c) => {
    const body = await c.req.json();
    const parsed = deltaUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
    }

    const db = getDb();
    const { propertyId, updates } = parsed.data;

    await db.transaction(async (tx) => {
      for (const u of updates) {
        const patch: Record<string, unknown> = { updatedAt: new Date() };
        if (u.availableCount !== undefined) patch.availableCount = u.availableCount;
        if (u.ratePaise !== undefined) patch.ratePaise = u.ratePaise;
        if (u.stopSell !== undefined) patch.stopSell = u.stopSell;
        if (u.closedToArrival !== undefined) patch.closedToArrival = u.closedToArrival;
        if (u.closedToDeparture !== undefined) patch.closedToDeparture = u.closedToDeparture;
        if (u.minStay !== undefined) patch.minStay = u.minStay;

        await tx
          .update(dailyInventory)
          .set(patch)
          .where(
            and(
              eq(dailyInventory.propertyId, propertyId),
              eq(dailyInventory.roomCategoryId, u.roomCategoryId),
              eq(dailyInventory.ratePlanId, u.ratePlanId),
              eq(dailyInventory.date, u.date)
            )
          );
      }

      await tx.insert(integrationEvents).values({
        propertyId,
        direction: 'push',
        eventType: 'delta_update',
        status: 'success',
        payload: { count: updates.length },
      });
    });

    return c.json({ updated: updates.length, status: 'success' });
  });

  // Integration event history
  app.get('/events', async (c) => {
    const db = getDb();
    const events = await db.select().from(integrationEvents).limit(50);
    return c.json({ events });
  });

  return app;
}

import { Hono } from 'hono';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import {
  tenants,
  properties,
  roomCategories,
  ratePlans,
  dailyInventory,
  integrationConnectors,
  type Database,
} from '@booking/db';

const createPropertySchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  address: z.string().min(2),
  city: z.string().min(2),
  state: z.string().min(2),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(7).max(20),
});

const createRoomSchema = z.object({
  propertyId: z.string().uuid(),
  code: z.string().min(2).max(10),
  name: z.string().min(2).max(120),
  description: z.string().default(''),
  totalRooms: z.number().int().min(1).max(500),
  maxAdults: z.number().int().min(1).default(2),
  maxChildren: z.number().int().min(0).default(1),
  maxOccupancy: z.number().int().min(1).default(3),
  baseRatePaise: z.number().int().min(10000),
});

export function createPropertyRoutes(getDb: () => Database) {
  const app = new Hono();

  // List all properties with their rooms
  app.get('/', async (c) => {
    const db = getDb();
    const props = await db.select().from(properties);
    const rooms = await db.select().from(roomCategories);
    const plans = await db.select().from(ratePlans);

    const enriched = props.map((p) => ({
      ...p,
      rooms: rooms.filter((r) => r.propertyId === p.id),
      ratePlans: plans.filter((rp) => rp.propertyId === p.id),
    }));

    return c.json({ properties: enriched });
  });

  // Onboard a new hotel/property (creates tenant, property, default EP/CP rate plans)
  app.post('/', async (c) => {
    const body = await c.req.json();
    const parsed = createPropertySchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
    }

    const input = parsed.data;
    const db = getDb();

    try {
      const result = await db.transaction(async (tx) => {
        const [tenant] = await tx
          .insert(tenants)
          .values({ name: input.name, slug: `${input.slug}-${Date.now().toString(36)}` })
          .returning();

        const [property] = await tx
          .insert(properties)
          .values({
            tenantId: tenant.id,
            name: input.name,
            slug: input.slug,
            address: input.address,
            city: input.city,
            state: input.state,
            contactEmail: input.contactEmail,
            contactPhone: input.contactPhone,
          })
          .returning();

        const plans = await tx
          .insert(ratePlans)
          .values([
            {
              propertyId: property.id,
              code: 'EP',
              name: 'Room Only (EP)',
              mealPlan: 'EP',
              cancellationPolicy: 'Free cancellation up to 24h before check-in',
              rateModifierPercent: 0,
            },
            {
              propertyId: property.id,
              code: 'CP',
              name: 'With Breakfast (CP)',
              mealPlan: 'CP',
              cancellationPolicy: 'Free cancellation up to 24h before check-in',
              rateModifierPercent: 15,
            },
          ])
          .returning();

        await tx.insert(integrationConnectors).values({
          propertyId: property.id,
          providerName: 'staah_ota_stub',
          enabled: false,
          config: { note: 'OTA integration disabled in V1' },
        });

        return { property, ratePlans: plans };
      });

      return c.json(result, 201);
    } catch (err) {
      return c.json(
        { error: err instanceof Error ? err.message : 'Failed to create property' },
        409
      );
    }
  });

  // Add a room category to a property & auto-seed 90 days of inventory
  app.post('/rooms', async (c) => {
    const body = await c.req.json();
    const parsed = createRoomSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
    }

    const input = parsed.data;
    const db = getDb();

    const plans = await db
      .select()
      .from(ratePlans)
      .where(eq(ratePlans.propertyId, input.propertyId));

    if (plans.length === 0) {
      return c.json({ error: 'No rate plans found for property' }, 404);
    }

    const [room] = await db.insert(roomCategories).values(input).returning();

    const today = new Date();
    const invRows: Array<typeof dailyInventory.$inferInsert> = [];
    for (let i = 0; i < 90; i++) {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      for (const plan of plans) {
        invRows.push({
          propertyId: input.propertyId,
          roomCategoryId: room.id,
          ratePlanId: plan.id,
          date: dateStr,
          availableCount: room.totalRooms,
          bookedCount: 0,
          ratePaise: Math.round(room.baseRatePaise * (1 + plan.rateModifierPercent / 100)),
          minStay: 1,
          maxStay: 30,
        });
      }
    }

    await db.insert(dailyInventory).values(invRows);
    return c.json({ room, seededDays: 90 }, 201);
  });

  return app;
}

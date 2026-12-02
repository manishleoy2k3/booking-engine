import { Hono } from 'hono';
import { z } from 'zod';
import { and, eq, gte, lt, sql } from 'drizzle-orm';
import {
  bookings,
  bookingItems,
  dailyInventory,
  payments,
  paymentEvents,
  properties,
  roomCategories,
  ratePlans,
  backgroundJobs,
  type Database,
} from '@booking/db';
import { verifyHmacSha256 } from '../lib/razorpay.js';
import { logStructured } from '../lib/logger.js';

const createBookingSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  propertyId: z.string().uuid(),
  roomCategoryId: z.string().uuid(),
  ratePlanId: z.string().uuid(),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.number().int().min(1).max(5).default(1),
  adults: z.number().int().min(1),
  children: z.number().int().min(0).default(0),
  guestName: z.string().min(2).max(120),
  guestEmail: z.string().email(),
  guestPhone: z.string().min(7).max(20),
  specialRequests: z.string().max(500).optional(),
});

function getStayDates(checkIn: string, checkOut: string): string[] {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  const dates: string[] = [];
  for (let d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 1)) {
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export function createBookingRoutes(
  getDb: () => Database,
  getEnv: () => { RAZORPAY_WEBHOOK_SECRET?: string }
) {
  const app = new Hono();

  app.get('/', async (c) => {
    const db = getDb();
    const list = await db.select().from(bookings).limit(50);
    return c.json({ bookings: list });
  });

  app.post('/', async (c) => {
    const body = await c.req.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
    }

    const input = parsed.data;
    const stayDates = getStayDates(input.checkIn, input.checkOut);
    if (stayDates.length === 0 || stayDates.length > 30) {
      return c.json({ error: 'Invalid stay dates (must be 1 to 30 nights)' }, 400);
    }

    const db = getDb();

    try {
      const result = await db.transaction(async (tx) => {
        // 1. Idempotency check
        const [existing] = await tx
          .select()
          .from(bookings)
          .where(eq(bookings.idempotencyKey, input.idempotencyKey))
          .limit(1);

        if (existing) {
          return { booking: existing, deduplicated: true };
        }

        // 2. Revalidate property, room category, and rate plan
        const [property] = await tx
          .select()
          .from(properties)
          .where(and(eq(properties.id, input.propertyId), eq(properties.isActive, true)))
          .limit(1);
        if (!property) throw new Error('PROPERTY_NOT_FOUND');

        const [room] = await tx
          .select()
          .from(roomCategories)
          .where(
            and(
              eq(roomCategories.id, input.roomCategoryId),
              eq(roomCategories.propertyId, property.id),
              eq(roomCategories.isActive, true)
            )
          )
          .limit(1);
        if (!room) throw new Error('ROOM_NOT_FOUND');

        if (
          input.adults > room.maxAdults * input.quantity ||
          input.adults + input.children > room.maxOccupancy * input.quantity
        ) {
          throw new Error('OCCUPANCY_EXCEEDED');
        }

        const [plan] = await tx
          .select()
          .from(ratePlans)
          .where(
            and(
              eq(ratePlans.id, input.ratePlanId),
              eq(ratePlans.propertyId, property.id),
              eq(ratePlans.isActive, true)
            )
          )
          .limit(1);
        if (!plan) throw new Error('RATE_PLAN_NOT_FOUND');

        // 3. Lock daily_inventory rows FOR UPDATE to prevent double-selling last room
        const lockedInv = await tx
          .select()
          .from(dailyInventory)
          .where(
            and(
              eq(dailyInventory.propertyId, property.id),
              eq(dailyInventory.roomCategoryId, room.id),
              eq(dailyInventory.ratePlanId, plan.id),
              gte(dailyInventory.date, input.checkIn),
              lt(dailyInventory.date, input.checkOut)
            )
          )
          .for('update');

        if (lockedInv.length !== stayDates.length) {
          throw new Error('INVENTORY_NOT_CONFIGURED_FOR_ALL_DATES');
        }

        let subtotalPaise = 0;
        for (const dayInv of lockedInv) {
          if (dayInv.stopSell) throw new Error(`STOP_SELL_ON_${dayInv.date}`);
          if (dayInv.availableCount - dayInv.bookedCount < input.quantity) {
            throw new Error(`INSUFFICIENT_INVENTORY_ON_${dayInv.date}`);
          }
          subtotalPaise += dayInv.ratePaise * input.quantity;
        }

        const taxPaise = Math.round(subtotalPaise * 0.12); // 12% GST
        const totalPaise = subtotalPaise + taxPaise;
        const holdExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        const bookingReference = `BDI-${Date.now().toString(36).toUpperCase()}`;

        // 4. Increment bookedCount
        for (const dayInv of lockedInv) {
          await tx
            .update(dailyInventory)
            .set({
              bookedCount: sql`${dailyInventory.bookedCount} + ${input.quantity}`,
              updatedAt: new Date(),
            })
            .where(eq(dailyInventory.id, dayInv.id));
        }

        // 5. Create booking & items
        const [booking] = await tx
          .insert(bookings)
          .values({
            propertyId: property.id,
            bookingReference,
            idempotencyKey: input.idempotencyKey,
            status: 'pending_payment',
            guestName: input.guestName,
            guestEmail: input.guestEmail,
            guestPhone: input.guestPhone,
            adults: input.adults,
            children: input.children,
            checkIn: input.checkIn,
            checkOut: input.checkOut,
            nights: stayDates.length,
            subtotalPaise,
            taxPaise,
            totalPaise,
            specialRequests: input.specialRequests ?? '',
            holdExpiresAt,
          })
          .returning();

        await tx.insert(bookingItems).values(
          lockedInv.map((dayInv) => ({
            bookingId: booking.id,
            roomCategoryId: room.id,
            ratePlanId: plan.id,
            date: dayInv.date,
            ratePaise: dayInv.ratePaise,
            quantity: input.quantity,
          }))
        );

        // 6. Enqueue durable hold expiration job
        await tx.insert(backgroundJobs).values({
          jobType: 'expire_hold',
          status: 'pending',
          payload: { bookingId: booking.id },
          runAt: holdExpiresAt,
        });

        return { booking, deduplicated: false };
      });

      return c.json(result, result.deduplicated ? 200 : 201);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'BOOKING_FAILED';
      logStructured('warn', 'Booking creation rejected', { reason: msg });
      return c.json({ error: msg }, 409);
    }
  });

  // Razorpay Webhook Verification & Confirmation
  app.post('/webhooks/razorpay', async (c) => {
    const rawBody = await c.req.text();
    const signature = c.req.header('x-razorpay-signature') ?? '';
    const secret = getEnv().RAZORPAY_WEBHOOK_SECRET ?? '';

    const isValid = await verifyHmacSha256(secret, rawBody, signature);
    if (!isValid) {
      logStructured('warn', 'Invalid Razorpay webhook signature');
      return c.json({ error: 'Invalid webhook signature' }, 401);
    }

    const payload = JSON.parse(rawBody) as {
      event: string;
      payload?: { payment?: { entity?: { id: string; order_id: string; amount: number } } };
    };

    const paymentEntity = payload.payload?.payment?.entity;
    const eventId = `${payload.event}:${paymentEntity?.id ?? Date.now()}`;
    const db = getDb();

    await db.transaction(async (tx) => {
      // Deduplicate webhook event
      const [existingEvent] = await tx
        .select()
        .from(paymentEvents)
        .where(eq(paymentEvents.eventId, eventId))
        .limit(1);

      if (existingEvent) return;

      await tx.insert(paymentEvents).values({
        provider: 'razorpay',
        eventId,
        eventType: payload.event,
        signatureVerified: true,
        payload,
        processedAt: new Date(),
      });

      if (payload.event === 'payment.captured' && paymentEntity) {
        const [payment] = await tx
          .select()
          .from(payments)
          .where(eq(payments.razorpayOrderId, paymentEntity.order_id))
          .limit(1);

        if (payment) {
          await tx
            .update(payments)
            .set({
              razorpayPaymentId: paymentEntity.id,
              status: 'captured',
              updatedAt: new Date(),
            })
            .where(eq(payments.id, payment.id));

          await tx
            .update(bookings)
            .set({
              status: 'confirmed',
              confirmedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(bookings.id, payment.bookingId));

          await tx.insert(backgroundJobs).values({
            jobType: 'send_email',
            status: 'pending',
            payload: { bookingId: payment.bookingId, template: 'booking_confirmed' },
          });
        }
      }
    });

    return c.json({ received: true });
  });

  return app;
}

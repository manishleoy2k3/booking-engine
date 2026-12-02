import { Hono } from 'hono';
import { and, eq, lte, sql } from 'drizzle-orm';
import { backgroundJobs, bookings, bookingItems, dailyInventory, type Database } from '@booking/db';
import { createEmailProvider } from '../lib/email.js';
import { logStructured } from '../lib/logger.js';

export async function processDueJobs(
  db: Database,
  env: { EMAIL_PROVIDER?: string; RESEND_API_KEY?: string; EMAIL_FROM?: string }
): Promise<{ processed: number }> {
  const now = new Date();
  const dueJobs = await db
    .select()
    .from(backgroundJobs)
    .where(and(eq(backgroundJobs.status, 'pending'), lte(backgroundJobs.runAt, now)))
    .limit(20);

  let processed = 0;
  const emailProvider = createEmailProvider(env);

  for (const job of dueJobs) {
    try {
      if (job.jobType === 'expire_hold') {
        const { bookingId } = job.payload as { bookingId: string };
        await db.transaction(async (tx) => {
          const [booking] = await tx
            .select()
            .from(bookings)
            .where(eq(bookings.id, bookingId))
            .for('update');

          if (booking && booking.status === 'pending_payment') {
            await tx
              .update(bookings)
              .set({ status: 'expired', updatedAt: new Date() })
              .where(eq(bookings.id, booking.id));

            const items = await tx
              .select()
              .from(bookingItems)
              .where(eq(bookingItems.bookingId, booking.id));

            for (const item of items) {
              await tx
                .update(dailyInventory)
                .set({
                  bookedCount: sql`GREATEST(0, ${dailyInventory.bookedCount} - ${item.quantity})`,
                  updatedAt: new Date(),
                })
                .where(
                  and(
                    eq(dailyInventory.roomCategoryId, item.roomCategoryId),
                    eq(dailyInventory.ratePlanId, item.ratePlanId),
                    eq(dailyInventory.date, item.date)
                  )
                );
            }
          }
        });
      } else if (job.jobType === 'send_email') {
        const { bookingId } = job.payload as { bookingId: string };
        const [booking] = await db
          .select()
          .from(bookings)
          .where(eq(bookings.id, bookingId))
          .limit(1);

        if (booking) {
          await emailProvider.send({
            to: booking.guestEmail,
            subject: `Booking Confirmed: ${booking.bookingReference} - Hotel Baidyanatham Inn`,
            html: `<p>Dear ${booking.guestName},</p><p>Your booking <strong>${booking.bookingReference}</strong> (${booking.checkIn} to ${booking.checkOut}) is confirmed.</p>`,
          });
        }
      }

      await db
        .update(backgroundJobs)
        .set({ status: 'completed', updatedAt: new Date() })
        .where(eq(backgroundJobs.id, job.id));
      processed++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown job error';
      logStructured('error', 'Background job failed', { jobId: job.id, error: msg });
      await db
        .update(backgroundJobs)
        .set({
          attempts: job.attempts + 1,
          status: job.attempts + 1 >= job.maxAttempts ? 'failed' : 'pending',
          lastError: msg,
          updatedAt: new Date(),
        })
        .where(eq(backgroundJobs.id, job.id));
    }
  }

  return { processed };
}

export function createJobRoutes(
  getDb: () => Database,
  getEnv: () => { EMAIL_PROVIDER?: string; RESEND_API_KEY?: string; EMAIL_FROM?: string }
) {
  const app = new Hono();

  app.post('/process', async (c) => {
    const result = await processDueJobs(getDb(), getEnv());
    return c.json(result);
  });

  return app;
}

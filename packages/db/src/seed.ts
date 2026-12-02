import { createDb, tenants, users, properties, roomCategories, ratePlans, dailyInventory, integrationConnectors } from './index.js';
import { createHash } from 'node:crypto';

const url =
  process.env.DATABASE_URL ??
  'postgresql://booking:booking_dev_password@localhost:5432/booking_engine';

function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

async function seed() {
  const db = createDb(url);
  console.log('Seeding Hotel Baidyanatham Inn...');

  const [tenant] = await db
    .insert(tenants)
    .values({
      name: 'Hotel Baidyanatham Inn',
      slug: 'baidyanatham-inn',
    })
    .onConflictDoNothing()
    .returning();

  if (!tenant) {
    console.log('Seed already applied. Skipping.');
    process.exit(0);
  }

  await db.insert(users).values({
    tenantId: tenant.id,
    email: 'admin@baidyanatham.local',
    name: 'Baidyanatham Admin',
    passwordHash: hashPassword('Admin@1234'),
    role: 'hotel_admin',
  });

  const [property] = await db
    .insert(properties)
    .values({
      tenantId: tenant.id,
      name: 'Hotel Baidyanatham Inn',
      slug: 'hotel-baidyanatham-inn',
      address: 'Temple Road, Deoghar',
      city: 'Deoghar',
      state: 'Jharkhand',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      contactEmail: 'reservations@baidyanatham.local',
      contactPhone: '+91-9876543210',
    })
    .returning();

  const [deluxeRoom, suiteRoom] = await db
    .insert(roomCategories)
    .values([
      {
        propertyId: property.id,
        code: 'DLX',
        name: 'Deluxe AC Room',
        description: 'Spacious AC room with king bed, Wi-Fi, and temple-view balcony.',
        totalRooms: 10,
        maxAdults: 2,
        maxChildren: 1,
        maxOccupancy: 3,
        baseRatePaise: 250000, // ₹2,500
        amenities: ['AC', 'Wi-Fi', 'TV', 'Hot Water'],
      },
      {
        propertyId: property.id,
        code: 'STE',
        name: 'Executive Family Suite',
        description: 'Premium suite for families with separate living area and breakfast.',
        totalRooms: 4,
        maxAdults: 4,
        maxChildren: 2,
        maxOccupancy: 5,
        baseRatePaise: 450000, // ₹4,500
        amenities: ['AC', 'Wi-Fi', 'TV', 'Mini Fridge', 'Balcony'],
      },
    ])
    .returning();

  const [epPlan, cpPlan] = await db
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

  // Seed 30 days of initial inventory (API supports full 365-day sync)
  const today = new Date();
  const rows: Array<typeof dailyInventory.$inferInsert> = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() + i);
    const dateStr = d.toISOString().slice(0, 10);

    for (const room of [deluxeRoom, suiteRoom]) {
      for (const plan of [epPlan, cpPlan]) {
        const ratePaise = Math.round(room.baseRatePaise * (1 + plan.rateModifierPercent / 100));
        rows.push({
          propertyId: property.id,
          roomCategoryId: room.id,
          ratePlanId: plan.id,
          date: dateStr,
          availableCount: room.totalRooms,
          bookedCount: 0,
          ratePaise,
          minStay: 1,
          maxStay: 30,
        });
      }
    }
  }

  await db.insert(dailyInventory).values(rows);

  await db.insert(integrationConnectors).values({
    propertyId: property.id,
    providerName: 'staah_ota_stub',
    enabled: false,
    config: { note: 'OTA integration disabled in V1' },
  });

  console.log('Seed completed successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

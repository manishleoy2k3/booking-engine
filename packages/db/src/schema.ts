import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  date,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

// ============================================================================
// 1. Multi-Tenant Auth & RBAC
// ============================================================================

export const tenants = pgTable('tenants', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: ['super_admin', 'hotel_admin', 'front_desk', 'staff'] })
      .notNull()
      .default('staff'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('users_tenant_email_idx').on(table.tenantId, table.email)]
);

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tenantId: uuid('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 2. Property, Room Categories & Rate Plans
// ============================================================================

export const properties = pgTable('properties', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  address: text('address').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  currency: text('currency').notNull().default('INR'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  checkInTime: text('check_in_time').notNull().default('14:00'),
  checkOutTime: text('check_out_time').notNull().default('11:00'),
  contactEmail: text('contact_email').notNull(),
  contactPhone: text('contact_phone').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const roomCategories = pgTable('room_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  totalRooms: integer('total_rooms').notNull(),
  maxAdults: integer('max_adults').notNull().default(2),
  maxChildren: integer('max_children').notNull().default(1),
  maxOccupancy: integer('max_occupancy').notNull().default(3),
  baseRatePaise: integer('base_rate_paise').notNull(),
  amenities: jsonb('amenities').$type<string[]>().notNull().default([]),
  imageKeys: jsonb('image_keys').$type<string[]>().notNull().default([]),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const ratePlans = pgTable('rate_plans', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  mealPlan: text('meal_plan', { enum: ['EP', 'CP', 'MAP', 'AP'] })
    .notNull()
    .default('EP'),
  cancellationPolicy: text('cancellation_policy').notNull().default('Non-refundable'),
  rateModifierPercent: integer('rate_modifier_percent').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 3. STAAH-Inspired 365-Day Date-Wise Inventory & Restrictions
// ============================================================================

export const dailyInventory = pgTable(
  'daily_inventory',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .notNull()
      .references(() => properties.id, { onDelete: 'cascade' }),
    roomCategoryId: uuid('room_category_id')
      .notNull()
      .references(() => roomCategories.id, { onDelete: 'cascade' }),
    ratePlanId: uuid('rate_plan_id')
      .notNull()
      .references(() => ratePlans.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    availableCount: integer('available_count').notNull(),
    bookedCount: integer('booked_count').notNull().default(0),
    ratePaise: integer('rate_paise').notNull(),
    minStay: integer('min_stay').notNull().default(1),
    maxStay: integer('max_stay').notNull().default(30),
    closedToArrival: boolean('closed_to_arrival').notNull().default(false),
    closedToDeparture: boolean('closed_to_departure').notNull().default(false),
    stopSell: boolean('stop_sell').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('daily_inv_room_rate_date_idx').on(
      table.roomCategoryId,
      table.ratePlanId,
      table.date
    ),
    index('daily_inv_prop_date_idx').on(table.propertyId, table.date),
  ]
);

// ============================================================================
// 4. Bookings, Booking Items & Payments
// ============================================================================

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id')
      .notNull()
      .references(() => properties.id, { onDelete: 'restrict' }),
    bookingReference: text('booking_reference').notNull().unique(),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    status: text('status', {
      enum: ['pending_payment', 'confirmed', 'cancelled', 'expired', 'failed'],
    })
      .notNull()
      .default('pending_payment'),
    guestName: text('guest_name').notNull(),
    guestEmail: text('guest_email').notNull(),
    guestPhone: text('guest_phone').notNull(),
    adults: integer('adults').notNull(),
    children: integer('children').notNull().default(0),
    checkIn: date('check_in').notNull(),
    checkOut: date('check_out').notNull(),
    nights: integer('nights').notNull(),
    subtotalPaise: integer('subtotal_paise').notNull(),
    taxPaise: integer('tax_paise').notNull().default(0),
    totalPaise: integer('total_paise').notNull(),
    specialRequests: text('special_requests').default(''),
    holdExpiresAt: timestamp('hold_expires_at', { withTimezone: true }).notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('bookings_prop_status_idx').on(table.propertyId, table.status)]
);

export const bookingItems = pgTable('booking_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  bookingId: uuid('booking_id')
    .notNull()
    .references(() => bookings.id, { onDelete: 'cascade' }),
  roomCategoryId: uuid('room_category_id')
    .notNull()
    .references(() => roomCategories.id, { onDelete: 'restrict' }),
  ratePlanId: uuid('rate_plan_id')
    .notNull()
    .references(() => ratePlans.id, { onDelete: 'restrict' }),
  date: date('date').notNull(),
  ratePaise: integer('rate_paise').notNull(),
  quantity: integer('quantity').notNull().default(1),
});

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  bookingId: uuid('booking_id')
    .notNull()
    .references(() => bookings.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull().default('razorpay'),
  razorpayOrderId: text('razorpay_order_id').notNull().unique(),
  razorpayPaymentId: text('razorpay_payment_id').unique(),
  amountPaise: integer('amount_paise').notNull(),
  currency: text('currency').notNull().default('INR'),
  status: text('status', { enum: ['created', 'authorized', 'captured', 'failed', 'refunded'] })
    .notNull()
    .default('created'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const paymentEvents = pgTable('payment_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  provider: text('provider').notNull().default('razorpay'),
  eventId: text('event_id').notNull().unique(),
  eventType: text('event_type').notNull(),
  signatureVerified: boolean('signature_verified').notNull().default(false),
  payload: jsonb('payload').notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 5. STAAH-Inspired Integration Connectors & Event History (OTA Disabled in V1)
// ============================================================================

export const integrationConnectors = pgTable('integration_connectors', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  providerName: text('provider_name').notNull(), // e.g., 'staah_ota_stub', 'booking_com'
  enabled: boolean('enabled').notNull().default(false), // Disabled in V1
  config: jsonb('config').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const integrationEvents = pgTable('integration_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  direction: text('direction', { enum: ['push', 'pull'] }).notNull(),
  eventType: text('event_type').notNull(), // e.g., 'inventory_sync_365', 'delta_update', 'reservation_push'
  status: text('status', { enum: ['pending', 'success', 'failed', 'skipped_v1'] })
    .notNull()
    .default('pending'),
  payload: jsonb('payload').notNull(),
  errorMessage: text('error_message'),
  retryCount: integer('retry_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 6. Durable Database-Backed Background Jobs
// ============================================================================

export const backgroundJobs = pgTable(
  'background_jobs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    jobType: text('job_type').notNull(), // 'expire_hold', 'send_email', 'reconcile_payment'
    status: text('status', { enum: ['pending', 'processing', 'completed', 'failed'] })
      .notNull()
      .default('pending'),
    payload: jsonb('payload').notNull(),
    attempts: integer('attempts').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(3),
    runAt: timestamp('run_at', { withTimezone: true }).defaultNow().notNull(),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('bg_jobs_status_run_at_idx').on(table.status, table.runAt)]
);

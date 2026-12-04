import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { enumerateStayNights } from "@/lib/inventory/availability";
import { calculateStayPrice } from "@/lib/pricing/engine";

export class BookingError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 400 | 404 | 409 = 400
  ) {
    super(message);
    this.name = "BookingError";
  }
}

export function generateBookingReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `HF-${code}`;
}

export interface CreateBookingInput {
  propertySlug: string;
  roomTypeId: string;
  ratePlanId: string;
  checkIn: string;
  checkOut: string;
  rooms: number;
  adults: number;
  children: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
  idempotencyKey: string;
  source?: string;
}

export async function createBookingWithHold(input: CreateBookingInput) {
  const existing = await prisma.booking.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    include: { items: true, holds: true },
  });
  if (existing) {
    return existing;
  }

  const nights = enumerateStayNights(input.checkIn, input.checkOut);
  const property = await prisma.property.findUnique({
    where: { slug: input.propertySlug },
    include: {
      bookingPolicy: true,
      taxRules: { where: { isActive: true } },
    },
  });
  if (!property) {
    throw new BookingError("Property not found", 404);
  }

  const roomType = await prisma.roomType.findFirst({
    where: { id: input.roomTypeId, propertyId: property.id, isActive: true },
  });
  if (!roomType) {
    throw new BookingError("Room type not found", 404);
  }

  let ratePlan = await prisma.ratePlan.findFirst({
    where: { id: input.ratePlanId, propertyId: property.id },
  });
  if (!ratePlan) {
    ratePlan = await prisma.ratePlan.findFirst({
      where: { propertyId: property.id, isActive: true },
      orderBy: { createdAt: "asc" },
    });
  }
  if (!ratePlan) {
    ratePlan = await prisma.ratePlan.create({
      data: {
        tenantId: property.tenantId,
        propertyId: property.id,
        code: "STD",
        name: "Standard Rate",
        isActive: true,
      },
    });
  }
  const resolvedRatePlanId = ratePlan.id;

  const holdMinutes = property.bookingPolicy?.holdExpiryMinutes ?? 10;
  const expiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);

  return prisma.$transaction(async (tx) => {
    // 1. Ensure daily_inventory rows exist & lock them FOR UPDATE
    for (const dateStr of nights) {
      const dateObj = new Date(`${dateStr}T00:00:00Z`);
      await tx.dailyInventory.upsert({
        where: { roomTypeId_date: { roomTypeId: roomType.id, date: dateObj } },
        update: {},
        create: {
          tenantId: property.tenantId,
          propertyId: property.id,
          roomTypeId: roomType.id,
          date: dateObj,
          totalSellable: roomType.totalRooms,
        },
      });
    }

    const startDate = new Date(`${nights[0]}T00:00:00Z`);
    const endDate = new Date(`${nights[nights.length - 1]}T00:00:00Z`);

    const lockedRows = await tx.$queryRaw<
      Array<{
        id: string;
        total_sellable: number;
        blocked_count: number;
        booked_count: number;
        held_count: number;
      }>
    >`
      SELECT id, total_sellable, blocked_count, booked_count, held_count
      FROM daily_inventory
      WHERE room_type_id = ${roomType.id}::uuid
        AND date >= ${startDate}::date
        AND date <= ${endDate}::date
      FOR UPDATE
    `;

    for (const row of lockedRows) {
      const avail = row.total_sellable - row.blocked_count - row.booked_count - row.held_count;
      if (avail < input.rooms) {
        throw new BookingError("Insufficient room inventory for selected dates", 409);
      }
    }

    // 2. Increment held_count atomically
    await tx.dailyInventory.updateMany({
      where: {
        roomTypeId: roomType.id,
        date: { gte: startDate, lte: endDate },
      },
      data: { heldCount: { increment: input.rooms } },
    });

    // 3. Authoritative backend pricing
    const dailyRates = await tx.dailyRate.findMany({
      where: {
        roomTypeId: roomType.id,
        ratePlanId: resolvedRatePlanId,
        date: { gte: startDate, lte: endDate },
      },
    });
    const rateMap = new Map(dailyRates.map((r) => [r.date.toISOString().slice(0, 10), r.rateMinor]));
    const nightlyRates = nights.map((d) => ({
      date: d,
      rateMinor: rateMap.get(d) ?? roomType.baseRateMinor,
    }));

    const pricing = calculateStayPrice({
      nightlyRates,
      rooms: input.rooms,
      extraAdults: Math.max(0, input.adults - roomType.maxAdults * input.rooms),
      extraChildren: Math.max(0, input.children - roomType.maxChildren * input.rooms),
      extraAdultMinor: roomType.extraAdultMinor,
      extraChildMinor: roomType.extraChildMinor,
      taxRules: property.taxRules.map((t) => ({
        name: t.name,
        rateBps: t.rateBps,
        isInclusive: t.isInclusive,
      })),
    });

    // 4. Create Guest, Booking, BookingItem, BookingHold, and StatusHistory
    const guest = await tx.guest.create({
      data: {
        tenantId: property.tenantId,
        propertyId: property.id,
        fullName: input.guestName,
        email: input.guestEmail.toLowerCase(),
        phone: input.guestPhone,
      },
    });

    const booking = await tx.booking.create({
      data: {
        tenantId: property.tenantId,
        propertyId: property.id,
        guestId: guest.id,
        reference: generateBookingReference(),
        idempotencyKey: input.idempotencyKey,
        status: "PENDING_PAYMENT",
        checkIn: new Date(`${input.checkIn}T00:00:00Z`),
        checkOut: new Date(`${input.checkOut}T00:00:00Z`),
        adults: input.adults,
        children: input.children,
        currency: property.currency,
        roomChargesMinor: pricing.roomChargesMinor,
        extraChargesMinor: pricing.extraPersonChargesMinor,
        discountMinor: pricing.discountMinor,
        taxMinor: pricing.totalTaxMinor,
        totalPayableMinor: pricing.totalPayableMinor,
        specialRequests: input.specialRequests,
        source: input.source ?? "HOSTED_PAGE",
        items: {
          create: {
            roomTypeId: roomType.id,
            ratePlanId: resolvedRatePlanId,
            quantity: input.rooms,
            nightlyRatesJson: nightlyRates,
            subtotalMinor: pricing.roomChargesMinor,
          },
        },
        holds: {
          create: {
            tenantId: property.tenantId,
            propertyId: property.id,
            roomTypeId: roomType.id,
            quantity: input.rooms,
            expiresAt,
          },
        },
        statusHistory: {
          create: {
            toStatus: "PENDING_PAYMENT",
            reason: "Booking created with temporary inventory hold",
          },
        },
      },
      include: { items: true, holds: true },
    });

    return booking;
  });
}

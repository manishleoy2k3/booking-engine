import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { computeAvailableRooms, enumerateStayNights } from "@/lib/inventory/availability";

const AvailabilityQuerySchema = z.object({
  propertySlug: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rooms: z.coerce.number().int().min(1).max(20).default(1),
});

export async function GET(req: NextRequest) {
  const parsed = AvailabilityQuerySchema.safeParse({
    propertySlug: req.nextUrl.searchParams.get("propertySlug"),
    checkIn: req.nextUrl.searchParams.get("checkIn"),
    checkOut: req.nextUrl.searchParams.get("checkOut"),
    rooms: req.nextUrl.searchParams.get("rooms") ?? 1,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid availability query", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  let nights: string[];
  try {
    nights = enumerateStayNights(parsed.data.checkIn, parsed.data.checkOut);
  } catch {
    return NextResponse.json({ error: "checkOut must be after checkIn" }, { status: 400 });
  }

  const property = await prisma.property.findUnique({
    where: { slug: parsed.data.propertySlug },
    include: {
      roomTypes: { where: { isActive: true } },
    },
  });

  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const startDate = new Date(`${nights[0]}T00:00:00Z`);
  const endDate = new Date(`${nights[nights.length - 1]}T00:00:00Z`);

  const inventoryRows = await prisma.dailyInventory.findMany({
    where: {
      propertyId: property.id,
      date: { gte: startDate, lte: endDate },
    },
  });

  const results = property.roomTypes.map((rt) => {
    const rtRows = inventoryRows
      .filter((r) => r.roomTypeId === rt.id)
      .map((r) => ({
        date: r.date.toISOString().slice(0, 10),
        totalSellable: r.totalSellable,
        blockedCount: r.blockedCount,
        bookedCount: r.bookedCount,
        heldCount: r.heldCount,
      }));

    const availableRooms = computeAvailableRooms(rtRows, rt.totalRooms, nights.length);
    return {
      roomTypeId: rt.id,
      name: rt.name,
      slug: rt.slug,
      description: rt.description,
      imageUrl: rt.imageUrl,
      maxAdults: rt.maxAdults,
      maxChildren: rt.maxChildren,
      baseRateMinor: rt.baseRateMinor,
      availableRooms,
      isAvailable: availableRooms >= parsed.data.rooms,
    };
  });

  return NextResponse.json({
    data: {
      propertyId: property.id,
      currency: property.currency,
      nights: nights.length,
      roomTypes: results,
    },
  });
}

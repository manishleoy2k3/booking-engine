import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BookingError, createBookingWithHold } from "@/lib/booking/service";

const CreateBookingSchema = z.object({
  propertySlug: z.string().min(1),
  roomTypeId: z.string().uuid(),
  ratePlanId: z.string().uuid(),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rooms: z.number().int().min(1).max(20),
  adults: z.number().int().min(1).max(40),
  children: z.number().int().min(0).max(20).default(0),
  guestName: z.string().min(2).max(120),
  guestEmail: z.string().email(),
  guestPhone: z.string().min(6).max(30),
  specialRequests: z.string().max(500).optional(),
  idempotencyKey: z.string().min(8).max(128),
  source: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const booking = await createBookingWithHold(parsed.data);
    return NextResponse.json({ data: booking }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

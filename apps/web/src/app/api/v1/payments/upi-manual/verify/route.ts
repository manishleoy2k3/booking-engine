import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sendReceptionBookingConfirmationEmail } from "@/lib/notifications/receptionEmail";

const VerifyUpiSchema = z.object({
  bookingId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = VerifyUpiSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { bookingId } = parsed.data;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: true,
        guest: true,
        items: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { bookingId: booking.id, provider: "UPI_MANUAL" },
        data: { status: "CAPTURED" },
      });

      await tx.booking.update({
        where: { id: booking.id },
        data: { status: "CONFIRMED" },
      });

      await tx.bookingStatusHistory.create({
        data: {
          bookingId: booking.id,
          fromStatus: booking.status,
          toStatus: "CONFIRMED",
          reason: "Manual UPI payment verified by hotel staff",
        },
      });
    });

    const firstItem = booking.items[0];
    await sendReceptionBookingConfirmationEmail({
      toEmail: booking.property.email,
      propertyName: booking.property.name,
      bookingReference: booking.reference,
      guestName: booking.guest?.fullName ?? "Guest",
      guestEmail: booking.guest?.email ?? "",
      guestPhone: booking.guest?.phone,
      roomTypeName: "Room",
      roomsCount: firstItem?.quantity ?? 1,
      checkIn: booking.checkIn.toISOString().slice(0, 10),
      checkOut: booking.checkOut.toISOString().slice(0, 10),
      totalAmountMinor: booking.taxMinor,
      currency: booking.currency,
      paymentMethod: "UPI Manual",
    });

    return NextResponse.json({
      data: {
        bookingId: booking.id,
        reference: booking.reference,
        status: "CONFIRMED",
      },
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

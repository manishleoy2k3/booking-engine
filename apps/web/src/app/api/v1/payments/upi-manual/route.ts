import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const UpiManualSchema = z.object({
  bookingReference: z.string().min(4),
  utrNumber: z.string().trim().min(6, "Enter a valid UPI transaction / UTR ID").max(64),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = UpiManualSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { bookingReference, utrNumber } = parsed.data;

    const booking = await prisma.booking.findUnique({
      where: { reference: bookingReference },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.status === "CONFIRMED") {
      return NextResponse.json({ error: "Booking is already confirmed" }, { status: 409 });
    }

    const payment = await prisma.payment.upsert({
      where: { providerOrderId: booking.reference },
      update: {
        providerPaymentId: utrNumber,
        status: "AUTHORIZED",
      },
      create: {
        tenantId: booking.tenantId,
        propertyId: booking.propertyId,
        bookingId: booking.id,
        provider: "UPI_MANUAL",
        providerOrderId: booking.reference,
        providerPaymentId: utrNumber,
        amountMinor: booking.totalPayableMinor,
        currency: booking.currency,
        status: "AUTHORIZED",
        idempotencyKey: `upi_${booking.reference}`,
      },
    });

    return NextResponse.json({
      data: {
        paymentId: payment.id,
        bookingReference: booking.reference,
        utrNumber: payment.providerPaymentId,
        status: payment.status,
      },
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendReceptionBookingConfirmationEmail } from "@/lib/notifications/receptionEmail";
import { decryptSecret } from "@/lib/crypto/secrets";
import { RazorpayAdapter } from "@/lib/payment/razorpay";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");
  const eventId = req.headers.get("x-razorpay-event-id");

  if (!signature || !eventId) {
    return NextResponse.json({ error: "Missing Razorpay webhook headers" }, { status: 400 });
  }

  // Deduplicate webhook events
  const existingEvent = await prisma.webhookEvent.findUnique({ where: { eventId } });
  if (existingEvent) {
    return NextResponse.json({ status: "duplicate_ignored" });
  }

  let payload: {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const orderId = payload.payload?.payment?.entity?.order_id;
  const paymentId = payload.payload?.payment?.entity?.id;
  if (!orderId) {
    return NextResponse.json({ error: "Missing order_id in webhook payload" }, { status: 400 });
  }

  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: orderId },
  });
  if (!payment) {
    return NextResponse.json({ error: "Payment order not found" }, { status: 404 });
  }

  const account = await prisma.paymentAccount.findUnique({
    where: { propertyId: payment.propertyId },
  });
  if (!account) {
    return NextResponse.json({ error: "Payment account not found" }, { status: 404 });
  }

  const encryptionKey = process.env.ENCRYPTION_KEY ?? "";
  const webhookSecret = decryptSecret(account.encryptedWebhookSecret, encryptionKey);
  const adapter = new RazorpayAdapter(account.keyId, "", webhookSecret);

  if (!adapter.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.webhookEvent.create({
      data: {
        provider: "RAZORPAY",
        eventId,
        eventType: payload.event ?? "unknown",
        payload: payload as object,
        processedAt: new Date(),
      },
    });

    if (payload.event === "payment.captured" && paymentId) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "CAPTURED", providerPaymentId: paymentId },
      });

      await tx.booking.update({
        where: { id: payment.bookingId },
        data: { status: "CONFIRMED" },
      });

      await tx.bookingStatusHistory.create({
        data: {
          bookingId: payment.bookingId,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "CONFIRMED",
          reason: `Payment captured (${paymentId})`,
        },
      });
    }
  });

  if (payload.event === "payment.captured" && paymentId) {
    const confirmedBooking = await prisma.booking.findUnique({
      where: { id: payment.bookingId },
      include: {
        property: true,
        guest: true,
        items: true,
      },
    });
    if (confirmedBooking) {
      const firstItem = confirmedBooking.items[0];
      await sendReceptionBookingConfirmationEmail({
        toEmail: confirmedBooking.property.email,
        propertyName: confirmedBooking.property.name,
        bookingReference: confirmedBooking.reference,
        guestName: confirmedBooking.guest?.fullName ?? "Guest",
        guestEmail: confirmedBooking.guest?.email ?? "",
        guestPhone: confirmedBooking.guest?.phone,
        roomTypeName: "Room",
        roomsCount: firstItem?.quantity ?? 1,
        checkIn: confirmedBooking.checkIn.toISOString().slice(0, 10),
        checkOut: confirmedBooking.checkOut.toISOString().slice(0, 10),
        totalAmountMinor: confirmedBooking.taxMinor,
        currency: confirmedBooking.currency,
        paymentMethod: "Razorpay",
        paymentReference: paymentId,
      });
    }
  }

  return NextResponse.json({ status: "processed" });
}

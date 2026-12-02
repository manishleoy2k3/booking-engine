import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto/secrets";
import { RazorpayAdapter } from "@/lib/payment/razorpay";

const CreateOrderSchema = z.object({
  bookingReference: z.string().min(4),
  idempotencyKey: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existingPayment = await prisma.payment.findUnique({
    where: { idempotencyKey: parsed.data.idempotencyKey },
  });
  if (existingPayment) {
    return NextResponse.json({ data: existingPayment });
  }

  const booking = await prisma.booking.findUnique({
    where: { reference: parsed.data.bookingReference },
  });
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  if (booking.status !== "PENDING_PAYMENT") {
    return NextResponse.json(
      { error: `Booking is in ${booking.status} status` },
      { status: 409 }
    );
  }

  const account = await prisma.paymentAccount.findUnique({
    where: { propertyId: booking.propertyId },
  });
  if (!account || !account.isActive) {
    return NextResponse.json(
      { error: "Property payment gateway is not configured" },
      { status: 422 }
    );
  }

  const encryptionKey = process.env.ENCRYPTION_KEY ?? "";
  const keySecret = decryptSecret(account.encryptedKeySecret, encryptionKey);
  const webhookSecret = decryptSecret(account.encryptedWebhookSecret, encryptionKey);

  const adapter = new RazorpayAdapter(account.keyId, keySecret, webhookSecret);
  const order = await adapter.createOrder({
    amountMinor: booking.totalPayableMinor,
    currency: booking.currency,
    receipt: booking.reference,
    notes: { bookingId: booking.id, propertyId: booking.propertyId },
  });

  const payment = await prisma.payment.create({
    data: {
      tenantId: booking.tenantId,
      propertyId: booking.propertyId,
      bookingId: booking.id,
      provider: "RAZORPAY",
      providerOrderId: order.providerOrderId,
      amountMinor: order.amountMinor,
      currency: order.currency,
      status: "CREATED",
      idempotencyKey: parsed.data.idempotencyKey,
    },
  });

  return NextResponse.json(
    {
      data: {
        paymentId: payment.id,
        providerOrderId: payment.providerOrderId,
        amountMinor: payment.amountMinor,
        currency: payment.currency,
        keyId: account.keyId,
      },
    },
    { status: 201 }
  );
}

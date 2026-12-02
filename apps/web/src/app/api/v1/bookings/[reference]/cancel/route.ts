import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const CancelSchema = z.object({
  email: z.string().email(),
  reason: z.string().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ reference: string }> }
) {
  const { reference } = await context.params;
  const body = await req.json();
  const parsed = CancelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: { guest: true },
  });

  if (!booking || booking.guest.email.toLowerCase() !== parsed.data.email.toLowerCase()) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  if (booking.status === "CANCELLED" || booking.status === "EXPIRED") {
    return NextResponse.json({ error: `Cannot cancel booking in ${booking.status} status` }, { status: 409 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const nextStatus = "CANCELLATION_REQUESTED" as const;
    const res = await tx.booking.update({
      where: { id: booking.id },
      data: { status: nextStatus },
    });

    await tx.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        fromStatus: booking.status,
        toStatus: nextStatus,
        reason: parsed.data.reason ?? "Guest requested cancellation",
      },
    });

    return res;
  });

  return NextResponse.json({ data: updated });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ reference: string }> }
) {
  const { reference } = await context.params;
  const email = req.nextUrl.searchParams.get("email")?.toLowerCase();

  if (!email) {
    return NextResponse.json({ error: "Guest email is required for booking lookup" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: {
      guest: { select: { fullName: true, email: true, phone: true } },
      items: true,
      property: { select: { name: true, slug: true, currency: true, timezone: true } },
    },
  });

  if (!booking || booking.guest.email.toLowerCase() !== email) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({ data: booking });
}

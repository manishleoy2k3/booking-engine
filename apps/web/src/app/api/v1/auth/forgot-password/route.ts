import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  getHotelManagerEmail,
  getPlatformAdminCredentials,
  setHotelManagerPassword,
  setPlatformAdminPassword,
} from "@/lib/auth/password-store";

const ForgotPasswordSchema = z.object({
  role: z.enum(["hotel_manager", "platform_admin"]),
  email: z.string().email(),
  propertySlug: z.string().optional(),
  newPassword: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ForgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid email and a new password (min 8 characters) are required." },
        { status: 400 }
      );
    }

    const { role, email, propertySlug, newPassword } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();

    if (role === "platform_admin") {
      const { email: adminEmail } = getPlatformAdminCredentials();
      if (normalizedEmail !== adminEmail) {
        return NextResponse.json(
          { error: "No Platform Admin account found for that email." },
          { status: 404 }
        );
      }
      setPlatformAdminPassword(newPassword);
      return NextResponse.json({
        data: { message: "Platform Admin password has been reset. You can now sign in." },
      });
    }

    let targetSlug = propertySlug?.trim().toLowerCase() || "";
    if (!targetSlug) {
      const match = normalizedEmail.match(/^desk@([a-z0-9-]+)\.hotelflow\.io$/);
      if (match) targetSlug = match[1];
    }

    if (!targetSlug) {
      return NextResponse.json(
        { error: "Property slug is required for Hotel Manager password reset." },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { slug: targetSlug },
      select: { slug: true },
    });

    if (!property || normalizedEmail !== getHotelManagerEmail(property.slug)) {
      return NextResponse.json(
        { error: "No Hotel Manager account found matching that property id and email." },
        { status: 404 }
      );
    }

    await setHotelManagerPassword(property.slug, newPassword);
    return NextResponse.json({
      data: { message: `Password reset for ${property.slug}. You can now sign in.` },
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

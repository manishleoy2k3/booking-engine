import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import {
  getHotelManagerEmail,
  getPlatformAdminCredentials,
  verifyHotelManagerPassword,
} from "@/lib/auth/password-store";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(["hotel_manager", "platform_admin"]),
  propertySlug: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const { email, password, role, propertySlug } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();

    if (role === "platform_admin") {
      const { email: adminEmail, password: adminPassword } = getPlatformAdminCredentials();

      if (normalizedEmail !== adminEmail || password !== adminPassword) {
        return NextResponse.json(
          { error: "Invalid Platform Admin email or password." },
          { status: 401 }
        );
      }

      const token = signSessionToken({
        userId: "platform-admin",
        email: normalizedEmail,
        isSuperAdmin: true,
      });

      const res = NextResponse.json({
        data: { role: "platform_admin", redirectTo: "/admin" },
      });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // Hotel Manager login
    let targetSlug = propertySlug?.trim().toLowerCase() || "";
    if (!targetSlug) {
      const match = normalizedEmail.match(/^desk@([a-z0-9-]+)\.hotelflow\.io$/);
      if (match) {
        targetSlug = match[1];
      }
    }

    if (!targetSlug) {
      return NextResponse.json(
        { error: "Please enter your Hotel Property Id (e.g. from onboarding)." },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { slug: targetSlug },
      select: { id: true, slug: true, tenantId: true, name: true },
    });

    if (!property) {
      return NextResponse.json(
        { error: "No hotel found with that property id." },
        { status: 401 }
      );
    }

    const expectedEmail = getHotelManagerEmail(property.slug);
    const isPasswordValid = await verifyHotelManagerPassword(property.slug, password);

    if (normalizedEmail !== expectedEmail || !isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid Hotel Manager email or password." },
        { status: 401 }
      );
    }

    const token = signSessionToken({
      userId: `manager-${property.id}`,
      email: normalizedEmail,
      isSuperAdmin: false,
      propertySlug: property.slug,
      tenantId: property.tenantId,
    });

    const res = NextResponse.json({
      data: {
        role: "hotel_manager",
        propertySlug: property.slug,
        redirectTo: `/dashboard/${property.slug}`,
      },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

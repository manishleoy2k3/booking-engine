import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionContext } from "@/lib/auth/session";
import { revokeUserSessions, setHotelManagerPassword } from "@/lib/auth/password-store";

const AdminResetSchema = z.object({
  propertySlug: z.string().min(1),
  newPassword: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const { actor } = await getSessionContext();
    if (!actor || !actor.isSuperAdmin) {
      return NextResponse.json({ error: "Forbidden: Platform Admin required." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = AdminResetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Property slug and a new password (min 8 characters) are required." },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { slug: parsed.data.propertySlug.trim().toLowerCase() },
      select: { id: true, slug: true },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found." }, { status: 404 });
    }

    await setHotelManagerPassword(property.slug, parsed.data.newPassword);
    revokeUserSessions(`manager-${property.id}`);

    return NextResponse.json({
      data: {
        propertySlug: property.slug,
        message: `Password reset for Hotel Manager (${property.slug}).`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

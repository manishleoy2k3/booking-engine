import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionContext } from "@/lib/auth/session";
import { setHotelManagerEmail } from "@/lib/auth/password-store";

const UpdateTenantSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  websiteUrl: z.string().nullable().optional(),
  upiId: z.string().nullable().optional(),
  logoUrl: z.string().nullable().optional(),
  managerEmail: z.string().email().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { actor } = await getSessionContext();
    if (!actor || !actor.isSuperAdmin) {
      return NextResponse.json({ error: "Forbidden: Platform Admin required." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const parsed = UpdateTenantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.tenant.findUnique({
      where: { id },
      include: { properties: { select: { id: true, slug: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    const { name, status, websiteUrl, upiId, logoUrl, managerEmail } = parsed.data;

    const updated = await prisma.tenant.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(status !== undefined ? { status } : {}),
      },
      include: {
        properties: {
          select: { id: true, name: true, slug: true, status: true },
        },
      },
    });

    const primaryProperty = existing.properties[0];
    if (primaryProperty) {
      if (
        name !== undefined ||
        websiteUrl !== undefined ||
        upiId !== undefined ||
        logoUrl !== undefined
      ) {
        await prisma.property.update({
          where: { id: primaryProperty.id },
          data: {
            ...(name !== undefined ? { name } : {}),
            ...(websiteUrl !== undefined ? { websiteUrl: websiteUrl || null } : {}),
            ...(upiId !== undefined ? { upiId: upiId || null } : {}),
            ...(logoUrl !== undefined ? { logoUrl: logoUrl || null } : {}),
          },
        });
      }
      if (managerEmail) {
        setHotelManagerEmail(primaryProperty.slug, managerEmail);
      }
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { actor } = await getSessionContext();
    if (!actor || !actor.isSuperAdmin) {
      return NextResponse.json({ error: "Forbidden: Platform Admin required." }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.tenant.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    await prisma.tenant.delete({ where: { id } });
    return NextResponse.json({ data: { id, deleted: true } });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete hotel/tenant. Remove dependent bookings first if any." },
      { status: 409 }
    );
  }
}

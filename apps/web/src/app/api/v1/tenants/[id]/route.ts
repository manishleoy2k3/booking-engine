import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionContext } from "@/lib/auth/session";

const UpdateTenantSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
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

    const existing = await prisma.tenant.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    const updated = await prisma.tenant.update({
      where: { id },
      data: parsed.data,
      include: {
        properties: {
          select: { id: true, name: true, slug: true, status: true },
        },
      },
    });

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

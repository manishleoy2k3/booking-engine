import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, resolveTenantAccess } from "@/lib/auth/rbac";
import { getSessionContext } from "@/lib/auth/session";

const UpdateRoomTypeSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(500).nullable().optional(),
  imageUrl: z.string().max(2_000_000).nullable().optional(),
  totalRooms: z.number().int().min(0).max(500).optional(),
  baseRateMinor: z.number().int().min(100).optional(),
  maxAdults: z.number().int().min(1).max(20).optional(),
  maxChildren: z.number().int().min(0).max(10).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.roomType.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Room type not found" }, { status: 404 });
    }

    const { actor, memberships } = await getSessionContext();
    if (actor) {
      resolveTenantAccess(actor, existing.tenantId, memberships, "property:write");
    }

    const body = await req.json();
    const parsed = UpdateRoomTypeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.roomType.update({
      where: { id },
      data: parsed.data,
    });

    if (parsed.data.totalRooms !== undefined) {
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      await prisma.dailyInventory.updateMany({
        where: { roomTypeId: id, date: { gte: today } },
        data: { totalSellable: parsed.data.totalRooms },
      });
    }

    return NextResponse.json({ data: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.roomType.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Room type not found" }, { status: 404 });
    }

    const { actor, memberships } = await getSessionContext();
    if (actor) {
      resolveTenantAccess(actor, existing.tenantId, memberships, "property:write");
    }

    await prisma.roomType.delete({ where: { id } });
    return NextResponse.json({ data: { id, deleted: true } });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Cannot delete room type. It may have existing bookings or rate plans." },
      { status: 409 }
    );
  }
}

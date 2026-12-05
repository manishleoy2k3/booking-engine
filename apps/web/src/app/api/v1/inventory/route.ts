import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, resolveTenantAccess } from "@/lib/auth/rbac";
import { getSessionContext } from "@/lib/auth/session";

const GetInventoryQuerySchema = z.object({
  propertySlug: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const PatchInventorySchema = z.object({
  propertySlug: z.string().min(1),
  updates: z
    .array(
      z.object({
        roomTypeId: z.string().uuid(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        totalSellable: z.number().int().min(0).max(500),
      })
    )
    .min(1)
    .max(400),
});

export async function GET(req: NextRequest) {
  const parsed = GetInventoryQuerySchema.safeParse({
    propertySlug: req.nextUrl.searchParams.get("propertySlug"),
    startDate: req.nextUrl.searchParams.get("startDate"),
    endDate: req.nextUrl.searchParams.get("endDate"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const property = await prisma.property.findUnique({
    where: { slug: parsed.data.propertySlug },
    include: {
      roomTypes: {
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const start = new Date(`${parsed.data.startDate}T00:00:00Z`);
  const end = new Date(`${parsed.data.endDate}T00:00:00Z`);

  const rows = await prisma.dailyInventory.findMany({
    where: {
      propertyId: property.id,
      date: { gte: start, lte: end },
    },
    select: {
      roomTypeId: true,
      date: true,
      totalSellable: true,
      blockedCount: true,
      bookedCount: true,
      heldCount: true,
    },
  });

  return NextResponse.json({
    data: {
      propertyId: property.id,
      roomTypes: property.roomTypes.map((rt) => ({
        id: rt.id,
        name: rt.name,
        totalRooms: rt.totalRooms,
      })),
      inventory: rows.map((r) => ({
        roomTypeId: r.roomTypeId,
        date: r.date.toISOString().slice(0, 10),
        totalSellable: r.totalSellable,
        blockedCount: r.blockedCount,
        bookedCount: r.bookedCount,
        heldCount: r.heldCount,
      })),
    },
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = PatchInventorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { slug: parsed.data.propertySlug },
    });
    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const { actor, memberships } = await getSessionContext();
    if (actor) {
      resolveTenantAccess(actor, property.tenantId, memberships, "property:write");
    }

    await prisma.$transaction(
      parsed.data.updates.map((u) => {
        const dateObj = new Date(`${u.date}T00:00:00Z`);
        return prisma.dailyInventory.upsert({
          where: {
            roomTypeId_date: {
              roomTypeId: u.roomTypeId,
              date: dateObj,
            },
          },
          update: {
            totalSellable: u.totalSellable,
          },
          create: {
            tenantId: property.tenantId,
            propertyId: property.id,
            roomTypeId: u.roomTypeId,
            date: dateObj,
            totalSellable: u.totalSellable,
          },
        });
      })
    );

    return NextResponse.json({ data: { updated: parsed.data.updates.length } });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

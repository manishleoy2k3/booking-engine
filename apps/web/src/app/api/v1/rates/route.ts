import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, resolveTenantAccess } from "@/lib/auth/rbac";
import { getSessionContext } from "@/lib/auth/session";

const UpsertRateSchema = z.object({
  propertyId: z.string().uuid(),
  roomTypeId: z.string().uuid(),
  ratePlanId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rateMinor: z.number().int().min(0),
});

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = UpsertRateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({ where: { id: parsed.data.propertyId } });
    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const { actor, memberships } = await getSessionContext();
    resolveTenantAccess(actor, property.tenantId, memberships, "inventory:write");

    const dateObj = new Date(`${parsed.data.date}T00:00:00Z`);
    const rate = await prisma.dailyRate.upsert({
      where: {
        roomTypeId_ratePlanId_date: {
          roomTypeId: parsed.data.roomTypeId,
          ratePlanId: parsed.data.ratePlanId,
          date: dateObj,
        },
      },
      update: { rateMinor: parsed.data.rateMinor },
      create: {
        tenantId: property.tenantId,
        propertyId: property.id,
        roomTypeId: parsed.data.roomTypeId,
        ratePlanId: parsed.data.ratePlanId,
        date: dateObj,
        rateMinor: parsed.data.rateMinor,
      },
    });

    return NextResponse.json({ data: rate });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

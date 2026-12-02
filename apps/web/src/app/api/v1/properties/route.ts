import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, resolveTenantAccess } from "@/lib/auth/rbac";
import { getSessionContext } from "@/lib/auth/session";

const CreatePropertySchema = z.object({
  tenantId: z.string().uuid(),
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  timezone: z.string().default("Asia/Kolkata"),
  currency: z.string().length(3).default("INR"),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().length(2).default("IN"),
});

export async function GET(req: NextRequest) {
  try {
    const tenantId = req.nextUrl.searchParams.get("tenantId");
    if (!tenantId) {
      return NextResponse.json({ error: "tenantId query parameter is required" }, { status: 400 });
    }

    const { actor, memberships } = await getSessionContext();
    resolveTenantAccess(actor, tenantId, memberships, "property:read");

    const properties = await prisma.property.findMany({
      where: { tenantId },
      include: { branding: true, bookingPolicy: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data: properties });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreatePropertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { actor, memberships } = await getSessionContext();
    resolveTenantAccess(actor, parsed.data.tenantId, memberships, "property:write");

    const property = await prisma.$transaction(async (tx) => {
      const created = await tx.property.create({
        data: {
          tenantId: parsed.data.tenantId,
          name: parsed.data.name,
          slug: parsed.data.slug,
          timezone: parsed.data.timezone,
          currency: parsed.data.currency,
          city: parsed.data.city,
          state: parsed.data.state,
          country: parsed.data.country,
          branding: { create: {} },
          bookingPolicy: { create: {} },
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: parsed.data.tenantId,
          actorId: actor?.userId,
          action: "PROPERTY_CREATED",
          entityType: "Property",
          entityId: created.id,
          metadata: { slug: created.slug },
        },
      });

      return created;
    });

    return NextResponse.json({ data: property }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

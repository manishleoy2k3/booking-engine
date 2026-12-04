import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, resolveTenantAccess } from "@/lib/auth/rbac";
import { getSessionContext } from "@/lib/auth/session";

const CreateRoomTypeSchema = z.object({
  propertyId: z.string().uuid(),
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  totalRooms: z.number().int().min(0).max(500),
  maxAdults: z.number().int().min(1).max(10).default(2),
  maxChildren: z.number().int().min(0).max(10).default(1),
  baseRateMinor: z.number().int().min(0),
  extraAdultMinor: z.number().int().min(0).default(0),
  extraChildMinor: z.number().int().min(0).default(0),
});

export async function GET(req: NextRequest) {
  try {
    const propertyId = req.nextUrl.searchParams.get("propertyId");
    if (!propertyId) {
      return NextResponse.json({ error: "propertyId query parameter is required" }, { status: 400 });
    }

    const property = await prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const { actor, memberships } = await getSessionContext();
    resolveTenantAccess(actor, property.tenantId, memberships, "inventory:read");

    const roomTypes = await prisma.roomType.findMany({
      where: { propertyId, tenantId: property.tenantId },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ data: roomTypes });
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
    const parsed = CreateRoomTypeSchema.safeParse(body);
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

    const roomType = await prisma.roomType.create({
      data: {
        tenantId: property.tenantId,
        propertyId: property.id,
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description,
        totalRooms: parsed.data.totalRooms,
        maxAdults: parsed.data.maxAdults,
        maxChildren: parsed.data.maxChildren,
        baseRateMinor: parsed.data.baseRateMinor,
        extraAdultMinor: parsed.data.extraAdultMinor,
        extraChildMinor: parsed.data.extraChildMinor,
      },
    });

    return NextResponse.json({ data: roomType }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSuperAdmin, type AuthenticatedActor } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/auth/supabase";

const CreateTenantSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(30).optional().or(z.literal("")),
  websiteUrl: z.string().url().optional().or(z.literal("")),
  logoUrl: z.string().url().optional().or(z.literal("")),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  timezone: z.string().min(1).optional(),
  currency: z.string().min(3).max(3).optional(),
  rooms: z
    .array(
      z.object({
        name: z.string().min(2).max(120),
        totalRooms: z.number().int().min(1).max(500),
        baseRateInr: z.number().min(100),
        maxAdults: z.number().int().min(1).max(20).default(2),
      })
    )
    .optional(),
});

async function getAuthenticatedActor(): Promise<AuthenticatedActor | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, isSuperAdmin: true },
  });

  if (!dbUser) {
    return null;
  }

  return {
    userId: dbUser.id,
    email: dbUser.email,
    isSuperAdmin: dbUser.isSuperAdmin,
  };
}

export async function GET() {
  try {
    const actor = await getAuthenticatedActor();
    assertSuperAdmin(actor);

    const tenants = await prisma.tenant.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { properties: true, memberships: true } },
      },
    });

    return NextResponse.json({ data: tenants });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    console.error("POST /api/v1/tenants error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await getAuthenticatedActor();
    const admin = actor?.isSuperAdmin ? assertSuperAdmin(actor) : actor;

    const body = await req.json();
    const parsed = CreateTenantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const tenant = await prisma.$transaction(async (tx) => {
      const created = await tx.tenant.create({
        data: {
          name: parsed.data.name,
          slug: parsed.data.slug,
          status: "ACTIVE",
        },
      });

      const property = await tx.property.create({
        data: {
          tenantId: created.id,
          name: parsed.data.name,
          slug: parsed.data.slug,
          email: parsed.data.email || null,
          phone: parsed.data.phone || null,
          websiteUrl: parsed.data.websiteUrl || null,
          logoUrl: parsed.data.logoUrl || null,
          primaryColor: parsed.data.primaryColor || "#4F46E5",
          timezone: parsed.data.timezone || "Asia/Kolkata",
          currency: parsed.data.currency || "INR",
          status: "ACTIVE",
        },
      });

      const initialRooms =
        parsed.data.rooms && parsed.data.rooms.length > 0
          ? parsed.data.rooms.map((r) => ({
              tenantId: created.id,
              propertyId: property.id,
              name: r.name,
              slug: r.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, ""),
              description: `${r.name} with modern amenities and complimentary Wi-Fi.`,
              maxAdults: r.maxAdults,
              maxChildren: 1,
              totalRooms: r.totalRooms,
              baseRateMinor: Math.round(r.baseRateInr * 100),
              isActive: true,
            }))
          : [
              {
                tenantId: created.id,
                propertyId: property.id,
                name: "Deluxe Room",
                slug: "deluxe-room",
                description:
                  "Spacious room with modern amenities, king bed, and complimentary Wi-Fi.",
                maxAdults: 2,
                maxChildren: 1,
                totalRooms: 10,
                baseRateMinor: 350000,
                isActive: true,
              },
              {
                tenantId: created.id,
                propertyId: property.id,
                name: "Executive Suite",
                slug: "executive-suite",
                description:
                  "Premium suite with separate living area, city view, and breakfast included.",
                maxAdults: 3,
                maxChildren: 2,
                totalRooms: 5,
                baseRateMinor: 550000,
                isActive: true,
              },
            ];

      await tx.roomType.createMany({
        data: initialRooms,
      });

      if (admin) {
        await tx.auditLog.create({
          data: {
            tenantId: created.id,
            actorId: admin.userId,
            action: "TENANT_CREATED",
            entityType: "Tenant",
            entityId: created.id,
            metadata: { slug: created.slug },
          },
        });
      }

      return created;
    });

    return NextResponse.json({ data: tenant }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    console.error("POST /api/v1/tenants error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

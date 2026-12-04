import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, resolveTenantAccess } from "@/lib/auth/rbac";
import { getSessionContext } from "@/lib/auth/session";

const UpdatePropertySchema = z.object({
  name: z.string().min(2).max(120).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(5).max(30).optional(),
  websiteUrl: z.string().url().optional(),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  upiId: z
    .string()
    .trim()
    .regex(/^[\w.\-_]+@[\w.-]+$/, "Invalid UPI ID format (e.g. hotel@okicici)")
    .max(100)
    .nullable()
    .optional(),
  status: z.enum(["ONBOARDING", "ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const property = await prisma.property.findUnique({
      where: { id },
      include: { branding: true, bookingPolicy: true, domains: true, allowedOrigins: true },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const authConfigured =
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    if (authConfigured) {
      const { actor, memberships } = await getSessionContext();
      resolveTenantAccess(actor, property.tenantId, memberships, "property:read");
    }

    return NextResponse.json({ data: property });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const authConfigured =
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    if (authConfigured) {
      const { actor, memberships } = await getSessionContext();
      resolveTenantAccess(actor, existing.tenantId, memberships, "property:write");
    }

    const body = await req.json();
    const parsed = UpdatePropertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.property.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

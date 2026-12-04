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
    const authConfigured =
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    const actor = await getAuthenticatedActor();
    const admin = authConfigured ? assertSuperAdmin(actor) : actor;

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
          status: "TRIAL",
        },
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

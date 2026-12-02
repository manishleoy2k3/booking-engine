import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, resolveTenantAccess } from "@/lib/auth/rbac";
import { getSessionContext } from "@/lib/auth/session";

const InviteUserSchema = z.object({
  email: z.string().email(),
  roleCode: z.enum(["PROPERTY_MANAGER", "RECEPTIONIST"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const property = await prisma.property.findUnique({ where: { id } });
    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const { actor, memberships } = await getSessionContext();
    resolveTenantAccess(actor, property.tenantId, memberships, "tenant:manage");

    const body = await req.json();
    const parsed = InviteUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await prisma.userInvitation.create({
      data: {
        tenantId: property.tenantId,
        propertyId: property.id,
        email: parsed.data.email.toLowerCase(),
        roleCode: parsed.data.roleCode,
        tokenHash,
        expiresAt,
      },
      select: {
        id: true,
        email: true,
        roleCode: true,
        status: true,
        expiresAt: true,
      },
    });

    return NextResponse.json({ data: invitation }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ propertySlug: string }> }
) {
  const { propertySlug } = await context.params;
  const origin = req.headers.get("origin");

  const property = await prisma.property.findUnique({
    where: { slug: propertySlug },
    include: {
      branding: true,
      allowedOrigins: { where: { isActive: true } },
    },
  });

  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  if (origin && property.allowedOrigins.length > 0) {
    const allowed = property.allowedOrigins.some((o) => o.origin === origin);
    if (!allowed) {
      return NextResponse.json({ error: "Origin not allowlisted" }, { status: 403 });
    }
  }

  return NextResponse.json({
    data: {
      propertySlug: property.slug,
      name: property.name,
      currency: property.currency,
      timezone: property.timezone,
      primaryColor: property.primaryColor,
      accentColor: property.branding?.accentColor ?? "#2563eb",
      fontFamily: property.branding?.fontFamily ?? "Inter",
      logoUrl: property.logoUrl,
    },
  });
}

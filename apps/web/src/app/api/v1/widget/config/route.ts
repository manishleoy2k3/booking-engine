import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const propertySlug = req.nextUrl.searchParams.get("propertySlug")?.trim();
  if (!propertySlug) {
    return NextResponse.json({ error: "propertySlug is required" }, { status: 400 });
  }

  const property = await prisma.property.findUnique({
    where: { slug: propertySlug },
    select: {
      id: true,
      name: true,
      slug: true,
      upiId: true,
      logoUrl: true,
      websiteUrl: true,
      currency: true,
    },
  });

  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  return NextResponse.json({ data: property });
}

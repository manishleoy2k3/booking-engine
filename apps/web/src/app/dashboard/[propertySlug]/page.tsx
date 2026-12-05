import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionContext } from "@/lib/auth/session";
import { DashboardClient } from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function HotelDashboardPage({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  const { propertySlug } = await params;
  const { actor } = await getSessionContext();
  if (!actor || (!actor.isSuperAdmin && actor.propertySlug !== propertySlug)) {
    redirect(
      `/login?role=hotel_manager&propertySlug=${encodeURIComponent(propertySlug)}&next=${encodeURIComponent(`/dashboard/${propertySlug}`)}`
    );
  }

  let dbConnected = false;
  let propertyId: string | null = null;
  let initialUpiId = "";
  let initialWebsiteUrl = "";
  let initialEmail = "";
  let initialLogoUrl = "";
  let propertyName = propertySlug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  let totalRooms = 0;
  let roomCategoriesCount = 0;
  let roomTypes: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    totalRooms: number;
    maxAdults: number;
    maxChildren: number;
    baseRateMinor: number;
    isActive: boolean;
  }> = [];
  let bookings: Array<{
    id: string;
    bookingReference: string;
    guestName: string;
    status: string;
    checkInDate: string;
    checkOutDate: string;
    totalAmountMinor: number;
    currency: string;
  }> = [];

  if (process.env.DATABASE_URL) {
    try {
      const property = await prisma.property.findUnique({
        where: { slug: propertySlug },
        include: {
          roomTypes: { orderBy: { createdAt: "desc" } },
          bookings: {
            orderBy: { createdAt: "desc" },
            take: 25,
            include: { guest: { select: { fullName: true } } },
          },
        },
      });
      dbConnected = true;
      if (property) {
        propertyId = property.id;
        initialUpiId = property.upiId ?? "";
        initialWebsiteUrl = property.websiteUrl ?? "";
        initialEmail = property.email ?? "";
        initialLogoUrl = property.logoUrl ?? "";
        propertyName = property.name;
        roomCategoriesCount = property.roomTypes.length;
        totalRooms = property.roomTypes.reduce((sum, rt) => sum + rt.totalRooms, 0);
        roomTypes = property.roomTypes.map((rt) => ({
          id: rt.id,
          name: rt.name,
          slug: rt.slug,
          description: rt.description,
          imageUrl: rt.imageUrl,
          totalRooms: rt.totalRooms,
          maxAdults: rt.maxAdults,
          maxChildren: rt.maxChildren,
          baseRateMinor: rt.baseRateMinor,
          isActive: rt.isActive,
        }));
        bookings = property.bookings.map((b) => ({
          id: b.id,
          bookingReference: b.reference,
          guestName: b.guest?.fullName || "Guest",
          status: b.status,
          checkInDate: b.checkIn.toISOString(),
          checkOutDate: b.checkOut.toISOString(),
          totalAmountMinor: b.taxMinor,
          currency: b.currency,
        }));
      }
    } catch {
      dbConnected = false;
    }
  }

  return (
    <DashboardClient
      propertyId={propertyId}
      propertySlug={propertySlug}
      propertyName={propertyName}
      initialUpiId={initialUpiId}
      initialWebsiteUrl={initialWebsiteUrl}
      initialEmail={initialEmail}
      initialLogoUrl={initialLogoUrl}
      totalRooms={totalRooms}
      roomCategoriesCount={roomCategoriesCount}
      roomTypes={roomTypes}
      bookings={bookings}
      dbConnected={dbConnected}
    />
  );
}

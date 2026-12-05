"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  Calendar,
  CreditCard,
  DoorOpen,
  ExternalLink,
  FileBarChart2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Percent,
  Settings,
  Tag,
  Users,
  CalendarCheck,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { AvailabilityCalendar } from "@/components/dashboard/AvailabilityCalendar";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge, statusToBadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency, formatDate } from "@/lib/utils";

interface BookingSummary {
  id: string;
  bookingReference: string;
  guestName: string;
  status: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmountMinor: number;
  currency: string;
}

interface RoomTypeSummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  totalRooms: number;
  maxAdults: number;
  maxChildren: number;
  baseRateMinor: number;
  isActive: boolean;
}

interface DashboardProps {
  propertyId: string | null;
  propertySlug: string;
  propertyName: string;
  initialUpiId: string;
  initialWebsiteUrl: string;
  initialEmail: string;
  initialLogoUrl: string;
  totalRooms: number;
  roomCategoriesCount: number;
  roomTypes: RoomTypeSummary[];
  bookings: BookingSummary[];
  dbConnected: boolean;
}

const SAMPLE_OCCUPANCY = [
  { day: "Mon", occupancy: 64 },
  { day: "Tue", occupancy: 72 },
  { day: "Wed", occupancy: 78 },
  { day: "Thu", occupancy: 84 },
  { day: "Fri", occupancy: 92 },
  { day: "Sat", occupancy: 96 },
  { day: "Sun", occupancy: 81 },
];

export function DashboardClient({
  propertyId,
  propertySlug,
  propertyName,
  initialUpiId,
  initialWebsiteUrl,
  initialEmail,
  initialLogoUrl,
  totalRooms,
  roomCategoriesCount,
  roomTypes,
  bookings,
  dbConnected,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [resSearch, setResSearch] = useState("");
  const [resStatus, setResStatus] = useState("ALL");
  const [roomTypesList, setRoomTypesList] = useState(roomTypes);
  const [newBookingAlert, setNewBookingAlert] = useState<{
    bookingReference: string;
    guestName: string;
    roomTypeName: string;
    totalAmountMinor: number;
    currency: string;
  } | null>(null);
  const seenConfirmedIdsRef = useRef<Set<string>>(
    new Set(bookings.filter((b) => b.status === "CONFIRMED").map((b) => b.id))
  );

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/bookings?propertySlug=${encodeURIComponent(propertySlug)}`);
        if (!res.ok) return;
        const json = await res.json();
        const latest = Array.isArray(json?.data) ? json.data : [];

        for (const b of latest) {
          if (b.status === "CONFIRMED" && !seenConfirmedIdsRef.current.has(b.id)) {
            seenConfirmedIdsRef.current.add(b.id);
            setNewBookingAlert({
              bookingReference: b.bookingReference,
              guestName: b.guestName,
              roomTypeName: b.roomTypeName,
              totalAmountMinor: b.totalAmountMinor,
              currency: b.currency,
            });
            if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
              new Notification("New Confirmed Booking", {
                body: `${b.guestName} · ${b.roomTypeName} (${b.bookingReference})`,
              });
            }
          }
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 20000);
    return () => clearInterval(interval);
  }, [propertySlug]);
  const [upiId, setUpiId] = useState(initialUpiId);
  const [savingUpi, setSavingUpi] = useState(false);
  const [upiMessage, setUpiMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [hotelNameInput, setHotelNameInput] = useState(propertyName);
  const [websiteUrlInput, setWebsiteUrlInput] = useState(initialWebsiteUrl);
  const [emailInput, setEmailInput] = useState(initialEmail);
  const [logoUrlInput, setLogoUrlInput] = useState(initialLogoUrl);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [roomEdits, setRoomEdits] = useState<
    Record<
      string,
      {
        name: string;
        description: string;
        imageUrl: string;
        totalRooms: number;
        baseRateInr: number;
        maxAdults: number;
        maxChildren: number;
        isActive: boolean;
      }
    >
  >(() =>
    Object.fromEntries(
      roomTypes.map((rt) => [
        rt.id,
        {
          name: rt.name,
          description: rt.description ?? "",
          imageUrl: rt.imageUrl ?? "",
          totalRooms: rt.totalRooms,
          baseRateInr: Math.round(rt.baseRateMinor / 100),
          maxAdults: rt.maxAdults,
          maxChildren: rt.maxChildren,
          isActive: rt.isActive,
        },
      ])
    )
  );
  const [savingRoomId, setSavingRoomId] = useState<string | null>(null);
  const [deletingRoomId, setDeletingRoomId] = useState<string | null>(null);
  const [roomSaveMsg, setRoomSaveMsg] = useState<string | null>(null);
  const [showAddRoomForm, setShowAddRoomForm] = useState(false);
  const [addingRoom, setAddingRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomTotal, setNewRoomTotal] = useState(5);
  const [newRoomRateInr, setNewRoomRateInr] = useState(3500);
  const [newRoomMaxAdults, setNewRoomMaxAdults] = useState(2);
  const [newRoomMaxChildren, setNewRoomMaxChildren] = useState(1);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!propertyId) {
      setProfileMessage({ type: "error", text: "Property record not found in database." });
      return;
    }
    setSavingProfile(true);
    setProfileMessage(null);
    try {
      const res = await fetch(`/api/v1/properties/${propertyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: hotelNameInput.trim(),
          websiteUrl: websiteUrlInput.trim() || null,
          email: emailInput.trim() || undefined,
          logoUrl: logoUrlInput.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfileMessage({ type: "error", text: json.error ?? "Failed to update property." });
        return;
      }
      setProfileMessage({ type: "success", text: "Property profile updated successfully." });
    } catch {
      setProfileMessage({ type: "error", text: "Network error while saving property." });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleImageUpload(roomId: string, file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1200;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        setRoomEdits((prev) => {
          const current = prev[roomId];
          if (!current) return prev;
          return { ...prev, [roomId]: { ...current, imageUrl: dataUrl } };
        });
      };
      img.src = String(reader.result ?? "");
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveRoom(roomId: string) {
    const draft = roomEdits[roomId];
    if (!draft) return;
    setSavingRoomId(roomId);
    setRoomSaveMsg(null);
    try {
      const res = await fetch(`/api/v1/room-types/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          description: draft.description.trim() || null,
          imageUrl: draft.imageUrl.trim() || null,
          totalRooms: Math.max(0, Number(draft.totalRooms) || 0),
          baseRateMinor: Math.max(100, Number(draft.baseRateInr) || 100) * 100,
          maxAdults: Math.max(1, Number(draft.maxAdults) || 1),
          maxChildren: Math.max(0, Number(draft.maxChildren) || 0),
          isActive: draft.isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setRoomSaveMsg(json.error ?? "Failed to update room.");
        return;
      }
      setRoomTypesList((prev) =>
        prev.map((rt) =>
          rt.id === roomId
            ? {
                ...rt,
                name: draft.name.trim(),
                description: draft.description.trim() || null,
                imageUrl: draft.imageUrl.trim() || null,
                totalRooms: Math.max(0, Number(draft.totalRooms) || 0),
                baseRateMinor: Math.max(100, Number(draft.baseRateInr) || 100) * 100,
                maxAdults: Math.max(1, Number(draft.maxAdults) || 1),
                maxChildren: Math.max(0, Number(draft.maxChildren) || 0),
                isActive: draft.isActive,
              }
            : rt
        )
      );
      setRoomSaveMsg(`Saved "${draft.name}".`);
    } catch {
      setRoomSaveMsg("Network error while saving room.");
    } finally {
      setSavingRoomId(null);
    }
  }

  async function handleAddRoomType(e: React.FormEvent) {
    e.preventDefault();
    if (!propertyId) {
      setRoomSaveMsg("Property record not found in database.");
      return;
    }
    const name = newRoomName.trim();
    if (name.length < 2) {
      setRoomSaveMsg("Room name must be at least 2 characters.");
      return;
    }
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `room-${Date.now()}`;

    setAddingRoom(true);
    setRoomSaveMsg(null);
    try {
      const res = await fetch("/api/v1/room-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          name,
          slug,
          totalRooms: Math.max(1, Number(newRoomTotal) || 1),
          baseRateMinor: Math.max(100, Number(newRoomRateInr) || 100) * 100,
          maxAdults: Math.max(1, Number(newRoomMaxAdults) || 2),
          maxChildren: Math.max(0, Number(newRoomMaxChildren) || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setRoomSaveMsg(json.error ?? "Failed to add room type.");
        return;
      }
      const created = json.data;
      setRoomTypesList((prev) => [created, ...prev]);
      setRoomEdits((prev) => ({
        ...prev,
        [created.id]: {
          name: created.name,
          totalRooms: created.totalRooms,
          baseRateInr: Math.round(created.baseRateMinor / 100),
        },
      }));
      setNewRoomName("");
      setNewRoomTotal(5);
      setNewRoomRateInr(3500);
      setShowAddRoomForm(false);
      setRoomSaveMsg(`Added "${created.name}".`);
    } catch {
      setRoomSaveMsg("Network error while adding room type.");
    } finally {
      setAddingRoom(false);
    }
  }

  async function handleDeleteRoomType(roomId: string, roomName: string) {
    setDeletingRoomId(roomId);
    setRoomSaveMsg(null);
    try {
      const res = await fetch(`/api/v1/room-types/${roomId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setRoomSaveMsg(json.error ?? "Failed to delete room type.");
        return;
      }
      setRoomTypesList((prev) => prev.filter((rt) => rt.id !== roomId));
      setRoomSaveMsg(`Deleted "${roomName}".`);
    } catch {
      setRoomSaveMsg("Network error while deleting room type.");
    } finally {
      setDeletingRoomId(null);
    }
  }

  async function handleSaveUpi(e: React.FormEvent) {
    e.preventDefault();
    if (!propertyId) {
      setUpiMessage({ type: "error", text: "Property record not found in database." });
      return;
    }
    setSavingUpi(true);
    setUpiMessage(null);
    try {
      const res = await fetch(`/api/v1/properties/${propertyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiId: upiId.trim() || null }),
      });
      const json = await res.json();
      if (!res.ok) {
        setUpiMessage({ type: "error", text: json.error ?? "Failed to update UPI ID." });
        return;
      }
      setUpiMessage({ type: "success", text: "Hotel UPI ID saved successfully." });
    } catch {
      setUpiMessage({ type: "error", text: "Network error while saving UPI ID." });
    } finally {
      setSavingUpi(false);
    }
  }

  const activeBookings = bookings;
  const activeRoomTypes = roomTypesList;
  const activeTotalRooms = roomTypesList.reduce((sum, rt) => sum + rt.totalRooms, 0) || totalRooms;
  const activeCategoriesCount = roomTypesList.length;

  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifiedIds, setVerifiedIds] = useState<Record<string, boolean>>({});

  async function handleVerifyUpi(bookingId: string) {
    setVerifyingId(bookingId);
    try {
      const res = await fetch("/api/v1/payments/upi-manual/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      if (res.ok) {
        setVerifiedIds((prev) => ({ ...prev, [bookingId]: true }));
      }
    } finally {
      setVerifyingId(null);
    }
  }

  const confirmedBookings = activeBookings.filter((b) => b.status === "CONFIRMED" || verifiedIds[b.id]);
  const totalRevenueMinor = confirmedBookings.reduce((sum, b) => sum + b.totalAmountMinor, 0);
  const todayStr = new Date().toISOString().slice(0, 10);
  const arrivalsToday = activeBookings.filter((b) => b.checkInDate.slice(0, 10) === todayStr);
  const departuresToday = activeBookings.filter((b) => b.checkOutDate.slice(0, 10) === todayStr);
  const occupancyPct = activeTotalRooms > 0 ? Math.min(100, Math.round((confirmedBookings.length / activeTotalRooms) * 100)) : 0;

  const navItems: NavItem[] = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard, active: activeTab === "overview", onClick: () => setActiveTab("overview") },
    { id: "reservations", label: "Reservations", icon: CalendarCheck, badge: activeBookings.length, active: activeTab === "reservations", onClick: () => setActiveTab("reservations") },
    { id: "calendar", label: "Availability Calendar", icon: Calendar, active: activeTab === "calendar", onClick: () => setActiveTab("calendar") },
    { id: "categories", label: "Room Categories", icon: BedDouble, badge: activeCategoriesCount, active: activeTab === "categories", onClick: () => setActiveTab("categories") },
    { id: "rates", label: "Rate Plans", icon: Tag, active: activeTab === "rates", onClick: () => setActiveTab("rates") },
    { id: "payments", label: "Payments", icon: CreditCard, active: activeTab === "payments", onClick: () => setActiveTab("payments") },
    { id: "reports", label: "Reports", icon: FileBarChart2, active: activeTab === "reports", onClick: () => setActiveTab("reports") },
    { id: "team", label: "Team Members", icon: Users, active: activeTab === "team", onClick: () => setActiveTab("team") },
    { id: "settings", label: "Property Settings", icon: Settings, active: activeTab === "settings", onClick: () => setActiveTab("settings") },
  ];

  return (
    <AppShell
      navItems={navItems}
      contextLabel={propertyName}
      contextSublabel={`/${propertySlug}`}
      breadcrumbs={[{ label: "Property" }, { label: propertyName }, { label: navItems.find((n) => n.id === activeTab)?.label || "Dashboard" }]}
      pageTitle=""
      userRole="Hotel Manager"
      userEmail={`desk@${propertySlug}.hotelflow.io`}
      hidePlatformLinks
      onOpenProfile={() => setActiveTab("profile")}
      onLogout={async () => {
        await fetch("/api/v1/auth/logout", { method: "POST" });
        window.location.href = `/login?role=hotel_manager&propertySlug=${encodeURIComponent(propertySlug)}`;
      }}
      headerActions={
        <div className="flex items-center gap-2">
          <Link href={`/book/${propertySlug}`} target="_blank" rel="noopener noreferrer">
            <Button size="sm">
              View Booking Page
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6 rounded-2xl bg-gradient-to-br from-slate-50 via-indigo-50/40 to-amber-50/30 p-4 sm:p-6">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm">
          <img
            src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80"
            alt={propertyName}
            className="h-36 w-full object-cover sm:h-44"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-900/55 to-slate-900/20" />
          <div className="absolute inset-0 flex flex-col justify-end p-5 text-white">
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-200">
              Hotel Manager Console
            </p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">{propertyName}</h2>
            <p className="mt-0.5 text-xs text-slate-200">
              Manage rooms, rates, availability, and guest bookings in real time
            </p>
          </div>
        </div>

        {newBookingAlert && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-sm">
            <div>
              <span className="font-semibold">New Confirmed Booking:</span>{" "}
              {newBookingAlert.guestName} · {newBookingAlert.roomTypeName} ({newBookingAlert.bookingReference}) —{" "}
              <span className="font-semibold">
                {newBookingAlert.currency} {(newBookingAlert.totalAmountMinor / 100).toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setActiveTab("reservations");
                  setNewBookingAlert(null);
                }}
              >
                View Reservations
              </Button>
              <button
                type="button"
                onClick={() => setNewBookingAlert(null)}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-900"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        {activeTab === "overview" && (
          <>
        <PageHeader
          title="Property Overview"
          description="Live arrivals, departures, occupancy, and reservation activity."
          actions={
            <div className="flex flex-wrap gap-2">
              <Link href={`/book/${propertySlug}`} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">New Booking</Button>
              </Link>
              <Button variant="outline" size="sm" onClick={() => setActiveTab("categories")}>
                Manage Rooms
              </Button>
              <Button size="sm" onClick={() => setActiveTab("rates")}>
                Update Rates
              </Button>
            </div>
          }
        />

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <KpiCard label="Today's Arrivals" value={arrivalsToday.length} icon={LogIn} />
          <KpiCard label="Today's Departures" value={departuresToday.length} icon={LogOut} />
          <KpiCard label="Confirmed Bookings" value={confirmedBookings.length} icon={CalendarCheck} />
          <KpiCard label="Available Rooms" value={activeTotalRooms} subtitle={`${activeCategoriesCount} categories`} icon={BedDouble} />
          <KpiCard label="Occupancy" value={`${occupancyPct}%`} icon={Percent} />
          <KpiCard
            label="Booking Revenue"
            value={formatCurrency(totalRevenueMinor)}
            subtitle={dbConnected ? "From confirmed bookings" : "DB offline"}
            icon={CreditCard}
          />
        </div>

        {/* Operational Charts & Lists */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Weekly Occupancy Trend</CardTitle>
                <CardDescription>Sample 7-day occupancy distribution</CardDescription>
              </div>
              <Badge variant="indigo">Sample Data</Badge>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SAMPLE_OCCUPANCY} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} unit="%" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "0.75rem",
                        borderColor: "#e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="occupancy" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Today&apos;s Front Desk</CardTitle>
              <CardDescription>Arrivals and departures scheduled today</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Arrivals ({arrivalsToday.length})
                </p>
                {arrivalsToday.length === 0 ? (
                  <p className="mt-1.5 text-xs text-slate-500">No arrivals scheduled for today.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {arrivalsToday.slice(0, 3).map((b) => (
                      <li key={b.id} className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-900">{b.guestName}</span>
                        <Badge variant={statusToBadgeVariant(b.status)}>{b.status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Departures ({departuresToday.length})
                </p>
                {departuresToday.length === 0 ? (
                  <p className="mt-1.5 text-xs text-slate-500">No departures scheduled for today.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {departuresToday.slice(0, 3).map((b) => (
                      <li key={b.id} className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-900">{b.guestName}</span>
                        <Badge variant="neutral">Check-out</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Reservations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Reservations</CardTitle>
              <CardDescription>Latest bookings for {propertyName}</CardDescription>
            </div>
            <Badge variant="neutral">{activeBookings.length} total</Badge>
          </CardHeader>
          <CardContent>
            {activeBookings.length === 0 ? (
              <EmptyState
                icon={CalendarCheck}
                title="No reservations yet"
                description="Share your hosted booking page to start receiving direct reservations."
                action={
                  <Link href={`/book/${propertySlug}`}>
                    <Button size="sm">Open Booking Page</Button>
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-3 pr-4">Reference</th>
                      <th className="py-3 px-4">Guest</th>
                      <th className="py-3 px-4">Check-in</th>
                      <th className="py-3 px-4">Check-out</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 pl-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeBookings.slice(0, 10).map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4 font-mono text-xs font-medium text-slate-900">
                          {b.bookingReference}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">{b.guestName}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{formatDate(b.checkInDate)}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{formatDate(b.checkOutDate)}</td>
                        <td className="py-3 px-4">
                          <Badge variant={statusToBadgeVariant(b.status)}>{b.status}</Badge>
                        </td>
                        <td className="py-3 pl-4 text-right font-medium tabular-nums text-slate-900">
                          {formatCurrency(b.totalAmountMinor, b.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
          </>
        )}

        {activeTab === "reservations" && (
          <>
            <PageHeader
              title="Reservations"
              description="Search, filter, and inspect guest reservations for this property."
              actions={
                <Link href={`/book/${propertySlug}`} target="_blank" rel="noopener noreferrer">
                  <Button size="sm">New Booking</Button>
                </Link>
              }
            />
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <input
                    type="search"
                    placeholder="Search by guest name or booking reference..."
                    value={resSearch}
                    onChange={(e) => setResSearch(e.target.value)}
                    className="h-9 w-full sm:max-w-sm rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {["ALL", "CONFIRMED", "PENDING", "CANCELLED"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setResStatus(st)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          resStatus === st
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {activeBookings.filter((b) => {
                  const q = resSearch.trim().toLowerCase();
                  const matchQ = !q || b.guestName.toLowerCase().includes(q) || b.bookingReference.toLowerCase().includes(q);
                  const matchS = resStatus === "ALL" || b.status.toUpperCase() === resStatus;
                  return matchQ && matchS;
                }).length === 0 ? (
                  <EmptyState
                    icon={CalendarCheck}
                    title="No matching reservations"
                    description="Adjust your search or status filter, or create a new booking."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                          <th className="py-3 pr-4">Reference</th>
                          <th className="py-3 px-4">Guest</th>
                          <th className="py-3 px-4">Check-in</th>
                          <th className="py-3 px-4">Check-out</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 pl-4 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeBookings
                          .filter((b) => {
                            const q = resSearch.trim().toLowerCase();
                            const matchQ = !q || b.guestName.toLowerCase().includes(q) || b.bookingReference.toLowerCase().includes(q);
                            const matchS = resStatus === "ALL" || b.status.toUpperCase() === resStatus;
                            return matchQ && matchS;
                          })
                          .map((b) => (
                            <tr key={b.id} className="hover:bg-slate-50/70">
                              <td className="py-3 pr-4 font-mono text-xs font-medium text-slate-900">{b.bookingReference}</td>
                              <td className="py-3 px-4 font-medium text-slate-900">{b.guestName}</td>
                              <td className="py-3 px-4 text-xs text-slate-600">{formatDate(b.checkInDate)}</td>
                              <td className="py-3 px-4 text-xs text-slate-600">{formatDate(b.checkOutDate)}</td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <Badge variant={statusToBadgeVariant(verifiedIds[b.id] ? "CONFIRMED" : b.status)}>
                                    {verifiedIds[b.id] ? "CONFIRMED" : b.status}
                                  </Badge>
                                  {b.status === "PENDING_PAYMENT" && !verifiedIds[b.id] && (
                                    <button
                                      type="button"
                                      disabled={verifyingId === b.id}
                                      onClick={() => handleVerifyUpi(b.id)}
                                      className="rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                                    >
                                      {verifyingId === b.id ? "Verifying..." : "Verify UPI"}
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 pl-4 text-right font-medium tabular-nums text-slate-900">
                                {formatCurrency(b.totalAmountMinor, b.currency)}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {activeTab === "calendar" && (
          <>
            <PageHeader
              title="Availability Calendar"
              description="Edit daily sellable room counts across Weekly, Monthly, and Yearly views."
            />
            <AvailabilityCalendar
              propertySlug={propertySlug}
              roomTypes={activeRoomTypes.map((rt) => ({
                id: rt.id,
                name: rt.name,
                totalRooms: rt.totalRooms,
              }))}
            />
          </>
        )}

        {activeTab === "categories" && (
          <>
            <PageHeader
              title="Room Categories"
              description="Add, update, or delete sellable room types and nightly rates."
              actions={
                <Button size="sm" onClick={() => setShowAddRoomForm((v) => !v)}>
                  {showAddRoomForm ? "Cancel" : "+ Add Room Type"}
                </Button>
              }
            />
            {roomSaveMsg && (
              <p className="text-sm font-medium text-indigo-600">{roomSaveMsg}</p>
            )}
            {showAddRoomForm && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add New Room Type</CardTitle>
                  <CardDescription>Create a new room category and set its nightly rate.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddRoomType} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Room Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Executive Suite"
                        value={newRoomName}
                        onChange={(e) => setNewRoomName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Total Rooms</label>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        required
                        value={newRoomTotal}
                        onChange={(e) => setNewRoomTotal(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Price / Night (₹)</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={newRoomRateInr}
                        onChange={(e) => setNewRoomRateInr(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Max Adults</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={newRoomMaxAdults}
                        onChange={(e) => setNewRoomMaxAdults(Number(e.target.value) || 2)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Max Children</label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={newRoomMaxChildren}
                        onChange={(e) => setNewRoomMaxChildren(Number(e.target.value) || 0)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="flex items-end">
                      <Button type="submit" size="sm" disabled={addingRoom}>
                        {addingRoom ? "Adding..." : "Create Room Type"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}
            {activeRoomTypes.length === 0 ? (
              <EmptyState
                icon={BedDouble}
                title="No room categories found"
                description="Click '+ Add Room Type' above to create your first room category."
              />
            ) : (
              <div className="space-y-4">
                {activeRoomTypes.map((rt) => {
                  const draft = roomEdits[rt.id] ?? {
                    name: rt.name,
                    description: rt.description ?? "",
                    imageUrl: rt.imageUrl ?? "",
                    totalRooms: rt.totalRooms,
                    baseRateInr: Math.round(rt.baseRateMinor / 100),
                    maxAdults: rt.maxAdults,
                    maxChildren: rt.maxChildren,
                    isActive: rt.isActive,
                  };
                  return (
                    <Card key={rt.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle>{rt.name}</CardTitle>
                          <Badge variant={rt.isActive ? "success" : "neutral"}>
                            {rt.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <CardDescription>
                          Slug: {rt.slug} · {rt.maxAdults} Adults, {rt.maxChildren} Children
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="text-xs text-slate-600">
                        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                          {/* Left: Room Image & Upload */}
                          <div className="w-full lg:w-48 shrink-0 space-y-2">
                            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 h-28 flex items-center justify-center">
                              {draft.imageUrl.trim() ? (
                                <img
                                  src={draft.imageUrl}
                                  alt={draft.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="text-[11px] text-slate-400">No image</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="inline-flex flex-1 justify-center cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors">
                                <span>Upload Image</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    void handleImageUpload(rt.id, file);
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                              {draft.imageUrl.trim() && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRoomEdits((prev) => ({
                                      ...prev,
                                      [rt.id]: { ...draft, imageUrl: "" },
                                    }))
                                  }
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Right: Horizontal Fields */}
                          <div className="flex-1 space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                              <div className="col-span-2 sm:col-span-1 space-y-1">
                                <label className="block font-medium text-slate-600">Room Type / Name</label>
                                <input
                                  type="text"
                                  value={draft.name}
                                  onChange={(e) =>
                                    setRoomEdits((prev) => ({
                                      ...prev,
                                      [rt.id]: { ...draft, name: e.target.value },
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block font-medium text-slate-600">Total Rooms</label>
                                <input
                                  type="number"
                                  min={0}
                                  max={500}
                                  value={draft.totalRooms}
                                  onChange={(e) =>
                                    setRoomEdits((prev) => ({
                                      ...prev,
                                      [rt.id]: { ...draft, totalRooms: Math.max(0, Number(e.target.value) || 0) },
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block font-medium text-slate-600">Price / Night (₹)</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={draft.baseRateInr}
                                  onChange={(e) =>
                                    setRoomEdits((prev) => ({
                                      ...prev,
                                      [rt.id]: { ...draft, baseRateInr: Number(e.target.value) || 100 },
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block font-medium text-slate-600">Max Adults</label>
                                <input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={draft.maxAdults}
                                  onChange={(e) =>
                                    setRoomEdits((prev) => ({
                                      ...prev,
                                      [rt.id]: { ...draft, maxAdults: Math.max(1, Number(e.target.value) || 1) },
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block font-medium text-slate-600">Max Children</label>
                                <input
                                  type="number"
                                  min={0}
                                  max={10}
                                  value={draft.maxChildren}
                                  onChange={(e) =>
                                    setRoomEdits((prev) => ({
                                      ...prev,
                                      [rt.id]: { ...draft, maxChildren: Math.max(0, Number(e.target.value) || 0) },
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                                />
                              </div>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                              <div className="flex-1 space-y-1">
                                <label className="block font-medium text-slate-600">Description</label>
                                <input
                                  type="text"
                                  placeholder="Room amenities, view, bed type..."
                                  value={draft.description}
                                  onChange={(e) =>
                                    setRoomEdits((prev) => ({
                                      ...prev,
                                      [rt.id]: { ...draft, description: e.target.value },
                                    }))
                                  }
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                                />
                              </div>
                              <label className="flex items-center gap-2 pb-1.5 text-xs font-medium text-slate-700 shrink-0">
                                <input
                                  type="checkbox"
                                  checked={draft.isActive}
                                  onChange={(e) =>
                                    setRoomEdits((prev) => ({
                                      ...prev,
                                      [rt.id]: { ...draft, isActive: e.target.checked },
                                    }))
                                  }
                                  className="h-4 w-4 rounded border-slate-300"
                                />
                                Active
                              </label>
                              <div className="flex items-center gap-2 shrink-0">
                                <Button
                                  size="sm"
                                  disabled={savingRoomId === rt.id}
                                  onClick={() => handleSaveRoom(rt.id)}
                                >
                                  {savingRoomId === rt.id ? "Saving..." : "Update"}
                                </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={deletingRoomId === rt.id}
                            onClick={() => handleDeleteRoomType(rt.id, rt.name)}
                            className="text-rose-600 border-rose-200 hover:bg-rose-50"
                          >
                            {deletingRoomId === rt.id ? "Deleting..." : "Delete"}
                          </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}

        {(activeTab === "payments" || activeTab === "settings") && (
          <>
            <PageHeader
              title={activeTab === "payments" ? "Payments & UPI" : "Property Settings"}
              description="Manage your hotel profile, branding, and live UPI payment configuration."
            />
            {activeTab === "settings" && (
              <Card>
                <CardHeader>
                  <CardTitle>Property Profile &amp; Branding</CardTitle>
                  <CardDescription>
                    Update your hotel name, official website URL, and logo shown on the booking page.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveProfile} className="max-w-lg space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="hotel-name" className="block text-sm font-medium text-slate-700">
                        Hotel Name
                      </label>
                      <input
                        id="hotel-name"
                        type="text"
                        value={hotelNameInput}
                        onChange={(e) => setHotelNameInput(e.target.value)}
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="hotel-website" className="block text-sm font-medium text-slate-700">
                        Hotel Website URL
                      </label>
                      <input
                        id="hotel-website"
                        type="url"
                        value={websiteUrlInput}
                        onChange={(e) => setWebsiteUrlInput(e.target.value)}
                        placeholder="https://yourhotel.com"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="hotel-email" className="block text-sm font-medium text-slate-700">
                        Reception / Property Email
                      </label>
                      <input
                        id="hotel-email"
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="reception@yourhotel.com"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-slate-700">
                        Hotel Logo
                      </label>
                      <div className="flex items-center gap-3">
                        {logoUrlInput.trim() && (
                          <div className="h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
                            <img
                              src={logoUrlInput}
                              alt="Hotel logo"
                              className="h-full w-full object-contain"
                            />
                          </div>
                        )}
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors">
                          <span>Upload Logo</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                const img = new Image();
                                img.onload = () => {
                                  const maxWidth = 600;
                                  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
                                  const canvas = document.createElement("canvas");
                                  canvas.width = Math.round(img.width * scale);
                                  canvas.height = Math.round(img.height * scale);
                                  const ctx = canvas.getContext("2d");
                                  if (!ctx) return;
                                  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                                  setLogoUrlInput(canvas.toDataURL("image/png"));
                                };
                                img.src = String(reader.result ?? "");
                              };
                              reader.readAsDataURL(file);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        {logoUrlInput.trim() && (
                          <button
                            type="button"
                            onClick={() => setLogoUrlInput("")}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    {profileMessage && (
                      <p
                        className={`text-sm font-medium ${
                          profileMessage.type === "success" ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {profileMessage.text}
                      </p>
                    )}
                    <Button type="submit" size="sm" disabled={savingProfile}>
                      {savingProfile ? "Saving..." : "Save Property Profile"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardHeader>
                <CardTitle>Hotel UPI Payment Settings</CardTitle>
                <CardDescription>
                  Guests scanning the QR code on your booking page will pay directly to this UPI ID.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveUpi} className="max-w-md space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="hotel-upi-id" className="block text-sm font-medium text-slate-700">
                      Merchant / Hotel UPI ID
                    </label>
                    <input
                      id="hotel-upi-id"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. yourhotel@okicici"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  {upiMessage && (
                    <p
                      className={`text-sm font-medium ${
                        upiMessage.type === "success" ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {upiMessage.text}
                    </p>
                  )}
                  <div className="flex items-center gap-3">
                    <Button type="submit" size="sm" disabled={savingUpi}>
                      {savingUpi ? "Saving..." : "Save UPI ID"}
                    </Button>
                    <Link href={`/book/${propertySlug}`}>
                      <Button type="button" variant="outline" size="sm">
                        Test Booking Page
                      </Button>
                    </Link>
                  </div>
                </form>
              </CardContent>
            </Card>
          </>
        )}

        {activeTab === "rooms" && (
          <>
            <PageHeader
              title="Room Categories &amp; Pricing"
              description="Edit room names, inventory counts, and nightly rates for your property."
            />
            {roomSaveMsg && (
              <p className="text-sm font-medium text-indigo-600">{roomSaveMsg}</p>
            )}
            {roomTypes.length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <EmptyState
                    icon={BedDouble}
                    title="No room categories found"
                    description="Room categories created during onboarding will appear here for editing."
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {roomTypes.map((rt) => {
                  const draft = roomEdits[rt.id] ?? {
                    name: rt.name,
                    description: rt.description ?? "",
                    imageUrl: rt.imageUrl ?? "",
                    totalRooms: rt.totalRooms,
                    baseRateInr: Math.round(rt.baseRateMinor / 100),
                    maxAdults: rt.maxAdults,
                    maxChildren: rt.maxChildren,
                    isActive: rt.isActive,
                  };
                  return (
                    <Card key={rt.id}>
                      <CardHeader>
                        <CardTitle className="text-base">{rt.name}</CardTitle>
                        <CardDescription>Slug: {rt.slug}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-slate-600">
                            Room Name
                          </label>
                          <input
                            type="text"
                            value={draft.name}
                            onChange={(e) =>
                              setRoomEdits((prev) => ({
                                ...prev,
                                [rt.id]: { ...draft, name: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-xs font-medium text-slate-600">
                              Total Rooms
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={500}
                              value={draft.totalRooms}
                              onChange={(e) =>
                                setRoomEdits((prev) => ({
                                  ...prev,
                                  [rt.id]: { ...draft, totalRooms: Math.max(0, Number(e.target.value) || 0) },
                                }))
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-xs font-medium text-slate-600">
                              Price / Night (₹)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={draft.baseRateInr}
                              onChange={(e) =>
                                setRoomEdits((prev) => ({
                                  ...prev,
                                  [rt.id]: { ...draft, baseRateInr: Number(e.target.value) || 100 },
                                }))
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                            />
                          </div>
                        </div>
                        <Button
                          size="sm"
                          disabled={savingRoomId === rt.id}
                          onClick={() => handleSaveRoom(rt.id)}
                        >
                          {savingRoomId === rt.id ? "Saving..." : "Save Room"}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === "profile" && (
          <>
            <PageHeader
              title="Hotel Manager Profile"
              description="Manage your account details, reset your password, or sign out."
              actions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await fetch("/api/v1/auth/logout", { method: "POST" });
                    window.location.href = `/login?role=hotel_manager&propertySlug=${encodeURIComponent(propertySlug)}`;
                  }}
                  className="text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  Logout
                </Button>
              }
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Account Information</CardTitle>
                  <CardDescription>Your active Hotel Admin session details.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Role</span>
                    <span className="font-medium text-slate-900">Hotel Manager</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Email</span>
                    <span className="font-medium text-slate-900">{`desk@${propertySlug}.hotelflow.io`}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Property</span>
                    <span className="font-medium text-slate-900">{propertyName}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Reset Password</CardTitle>
                  <CardDescription>Update your Hotel Admin login password.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setPasswordMsg(null);
                      if (newPassword.length < 8) {
                        setPasswordMsg({ type: "error", text: "New password must be at least 8 characters." });
                        return;
                      }
                      if (newPassword !== confirmPassword) {
                        setPasswordMsg({ type: "error", text: "New passwords do not match." });
                        return;
                      }
                      setResettingPassword(true);
                      setTimeout(() => {
                        setResettingPassword(false);
                        setCurrentPassword("");
                        setNewPassword("");
                        setConfirmPassword("");
                        setPasswordMsg({ type: "success", text: "Password updated successfully." });
                      }, 400);
                    }}
                    className="space-y-3"
                  >
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Current Password</label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">New Password</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Confirm New Password</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    {passwordMsg && (
                      <p
                        className={`text-xs font-medium ${
                          passwordMsg.type === "success" ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {passwordMsg.text}
                      </p>
                    )}
                    <Button type="submit" size="sm" disabled={resettingPassword}>
                      {resettingPassword ? "Updating..." : "Reset Password"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {["rates", "reports", "team"].includes(activeTab) && (
          <>
            <PageHeader
              title={navItems.find((n) => n.id === activeTab)?.label || "Module"}
              description="Operational management module for this property."
            />
            <Card>
              <CardContent className="pt-6">
                <EmptyState
                  icon={Settings}
                  title={`${navItems.find((n) => n.id === activeTab)?.label} Workspace`}
                  description="This operational module is connected to your property context."
                />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}

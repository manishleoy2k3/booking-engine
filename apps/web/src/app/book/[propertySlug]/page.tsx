"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  BedDouble,
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  Copy,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Users,
  Wifi,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency } from "@/lib/utils";

interface RoomAvailabilityResult {
  roomTypeId: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  maxAdults: number;
  maxChildren: number;
  baseRateMinor: number;
  availableRooms: number;
  isAvailable: boolean;
}

type RatePlanOption = "ROOM_ONLY" | "BREAKFAST";

const ROOM_IMAGES = [
  "/images/workspaces-bg.jpg",
  "/images/capabilities-bg.jpg",
  "/images/hero-bg.jpg",
];

export default function HostedBookingPage() {
  const params = useParams<{ propertySlug: string }>();
  const propertySlug = params?.propertySlug ?? "hotel-baidyanatham-inn";
  const defaultTitle = propertySlug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  const [propertyTitle, setPropertyTitle] = useState(defaultTitle);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [websiteUrl, setWebsiteUrl] = useState<string | null>(null);
  const [checkIn, setCheckIn] = useState("2026-12-15");
  const [checkOut, setCheckOut] = useState("2026-12-17");
  const [rooms, setRooms] = useState(1);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [promoCode, setPromoCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<RoomAvailabilityResult[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<RoomAvailabilityResult | null>(null);
  const [ratePlan, setRatePlan] = useState<RatePlanOption>("ROOM_ONLY");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string | null>(null);
  const [upiId, setUpiId] = useState("");
  const [utrNumber, setUtrNumber] = useState("");
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    if (!propertySlug) return;
    fetch(`/api/v1/widget/config?propertySlug=${encodeURIComponent(propertySlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data?.upiId) {
          setUpiId(json.data.upiId);
        }
        if (json?.data?.name) {
          setPropertyTitle(json.data.name);
        }
        if (json?.data?.logoUrl) {
          setLogoUrl(json.data.logoUrl);
        }
        if (json?.data?.websiteUrl) {
          setWebsiteUrl(json.data.websiteUrl);
        }
      })
      .catch(() => {
        // Keep fallback values if config endpoint is unavailable
      });

    // Auto-load rooms on initial visit so newly onboarded hotels look immediately bookable
    fetch(
      `/api/v1/availability?propertySlug=${encodeURIComponent(propertySlug)}&checkIn=${checkIn}&checkOut=${checkOut}&rooms=${rooms}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        setHasSearched(true);
        const raw = json?.data?.roomTypes ?? json?.roomTypes ?? json?.data;
        const list = Array.isArray(raw) ? raw : [];
        if (list.length > 0) {
          setResults(list);
          setSelectedRoom(list[0]);
        } else {
          setResults([]);
          setSelectedRoom(null);
        }
      })
      .catch(() => {
        setHasSearched(true);
        setResults([]);
        setSelectedRoom(null);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertySlug]);

  const nights = Math.max(
    1,
    Math.round(
      (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)
    ) || 1
  );

  const breakfastAddonPerNightMinor = ratePlan === "BREAKFAST" ? 50000 : 0;
  const effectiveNightlyMinor = selectedRoom
    ? selectedRoom.baseRateMinor + breakfastAddonPerNightMinor
    : 0;
  const subtotalMinor = effectiveNightlyMinor * nights * rooms;
  const promoDiscountMinor =
    promoCode.trim().toUpperCase() === "DIRECT10" ? Math.round(subtotalMinor * 0.1) : 0;
  const discountedSubtotalMinor = Math.max(0, subtotalMinor - promoDiscountMinor);
  const taxMinor = Math.round(discountedSubtotalMinor * 0.12);
  const totalMinor = discountedSubtotalMinor + taxMinor;

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setHasSearched(true);
    setBookingRef(null);
    setUpiQrDataUrl(null);
    setPaymentSubmitted(false);
    try {
      const res = await fetch(
        `/api/v1/availability?propertySlug=${encodeURIComponent(propertySlug)}&checkIn=${checkIn}&checkOut=${checkOut}&rooms=${rooms}`
      );
      const json = await res.json();
      if (!res.ok) {
        setResults([]);
        setSelectedRoom(null);
        setError(json.error || "Failed to load room availability.");
      } else {
        const raw = json?.data?.roomTypes ?? json?.roomTypes ?? json?.data;
        const list = Array.isArray(raw) ? raw : [];
        setResults(list);
        setSelectedRoom(list.find((r: RoomAvailabilityResult) => r.isAvailable) ?? null);
        if (list.length > 0 && list.every((r: RoomAvailabilityResult) => !r.isAvailable)) {
          const maxAvail = Math.max(...list.map((r: RoomAvailabilityResult) => r.availableRooms));
          setError(
            maxAvail > 0
              ? `Only ${maxAvail} ${maxAvail === 1 ? "room is" : "rooms are"} available for the selected dates. Please reduce the number of rooms.`
              : "No rooms are available for the selected dates."
          );
        }
      }
    } catch {
      setResults([]);
      setSelectedRoom(null);
      setError("Live database unreachable — could not load room availability.");
    } finally {
      setLoading(false);
    }
  }

  async function handleProceedToPayment() {
    if (!selectedRoom) return;
    const trimmedName = guestName.trim();
    const trimmedEmail = guestEmail.trim();
    if (trimmedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmittingBooking(true);
    setError(null);
    try {
      const totalInr = (totalMinor / 100).toFixed(2);
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        selectedRoom.roomTypeId
      );

      let ref = `HB-${Date.now().toString().slice(-6)}`;
      if (isUuid) {
        const res = await fetch("/api/v1/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            propertySlug,
            roomTypeId: selectedRoom.roomTypeId,
            ratePlanId: selectedRoom.roomTypeId,
            checkIn,
            checkOut,
            rooms,
            adults,
            children,
            guestName: trimmedName,
            guestEmail: trimmedEmail,
            guestPhone: guestPhone.trim() || "+91 9999999999",
            idempotencyKey: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
            source: "WIDGET",
          }),
        });
        const json = await res.json();
        if (!res.ok && res.status !== 201) {
          const fieldErrors = json.details?.fieldErrors as Record<string, string[]> | undefined;
          const firstFieldError = fieldErrors
            ? Object.entries(fieldErrors)
                .filter(([, msgs]) => msgs && msgs.length > 0)
                .map(([field, msgs]) => `${field}: ${msgs[0]}`)
                .join(", ")
            : "";
          setError(
            firstFieldError
              ? `${json.error ?? "Validation failed"} (${firstFieldError})`
              : json.error ?? "Could not create booking. Please try again."
          );
          return;
        }
        ref = json.data?.reference ?? ref;
      }

      setBookingRef(ref);
      const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
        propertyTitle
      )}&am=${totalInr}&cu=INR&tn=${encodeURIComponent(ref)}`;
      setUpiQrDataUrl(
        `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUrl)}`
      );
    } catch {
      setError("Network error while creating booking.");
    } finally {
      setSubmittingBooking(false);
    }
  }

  async function handleSubmitUtr(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingRef || !utrNumber.trim()) return;
    setSubmittingUtr(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/payments/upi-manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingReference: bookingRef,
          utrNumber: utrNumber.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to submit UTR");
        return;
      }
      setPaymentSubmitted(true);
    } catch {
      setError("Network error while submitting UTR.");
    } finally {
      setSubmittingUtr(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Property Hero Banner */}
      <header className="relative overflow-hidden bg-slate-950 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/65 to-slate-950/50"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-16 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${propertyTitle} logo`}
                className="h-14 w-14 sm:h-16 sm:w-16 rounded-xl border border-white/25 bg-white object-contain p-1.5 shadow-md shrink-0"
              />
            ) : (
              <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-xl font-bold text-white backdrop-blur-md shadow-md shrink-0">
                {propertyTitle
                  .split(" ")
                  .slice(0, 2)
                  .map((w) => w.charAt(0).toUpperCase())
                  .join("")}
              </div>
            )}

            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {propertyTitle}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-indigo-300" />
                  Direct Hotel Reservation Portal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-indigo-300" />
                  Check-in 2:00 PM · Check-out 11:00 AM
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 -mt-8 pb-16 space-y-8 relative z-10">
        {/* Search & Filter Bar */}
        <Card className="shadow-lg border-slate-200/90 bg-white">
          <CardContent className="p-5 sm:p-6">
            <form
              onSubmit={handleSearch}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 items-end"
            >
              <Input
                label="Check-in"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
              />
              <Input
                label="Check-out"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
              />
              <Input
                label="Adults"
                type="number"
                min={1}
                max={20}
                value={adults}
                onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
                required
              />
              <Input
                label="Rooms"
                type="number"
                min={1}
                max={10}
                value={rooms}
                onChange={(e) => setRooms(Math.max(1, Number(e.target.value) || 1))}
                required
              />
              <Input
                label="Promo Code"
                placeholder="DIRECT10"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
              />
              <Button type="submit" size="lg" loading={loading} className="w-full">
                <Calendar className="h-4 w-4" />
                Search Rooms
              </Button>
            </form>
          </CardContent>
        </Card>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 2-Column Booking Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Room & Rate Plan Cards */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Available Rooms ({results.length})
              </h2>
              <span className="text-xs sm:text-sm text-slate-500">
                {nights} night{nights > 1 ? "s" : ""} · {adults} adult{adults > 1 ? "s" : ""} · {rooms} room{rooms > 1 ? "s" : ""}
              </span>
            </div>

            {!hasSearched ? (
              <EmptyState
                icon={BedDouble}
                title="Select your dates to view available rooms"
                description="Choose your check-in and check-out dates above to see live room availability and rates."
              />
            ) : results.length === 0 && !loading ? (
              <EmptyState
                icon={BedDouble}
                title="No rooms available for these dates"
                description="Try adjusting your check-in or check-out dates or reducing the number of rooms."
              />
            ) : (
              <div className="space-y-5">
                {results.map((room, idx) => {
                  const isSelected = selectedRoom?.roomTypeId === room.roomTypeId;
                  const rackRateMinor = Math.round(room.baseRateMinor * 1.15);
                  const roomImg = ROOM_IMAGES[idx % ROOM_IMAGES.length];

                  return (
                    <Card
                      key={room.roomTypeId}
                      className={`overflow-hidden transition-all ${
                        isSelected
                          ? "ring-2 ring-indigo-600 border-indigo-600 shadow-md"
                          : "hover:border-slate-300"
                      }`}
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12">
                        {/* Room Photo */}
                        <div className="md:col-span-4 relative min-h-[190px] bg-slate-200">
                          <img
                            src={room.imageUrl || roomImg}
                            alt={room.name}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute top-3 left-3">
                            <Badge variant={room.isAvailable ? "success" : "danger"}>
                              {room.isAvailable
                                ? `${room.availableRooms} Left`
                                : room.availableRooms > 0
                                  ? `Only ${room.availableRooms} ${room.availableRooms === 1 ? "Room" : "Rooms"} Available`
                                  : "Sold Out"}
                            </Badge>
                          </div>
                        </div>

                        {/* Room Details & Rate Plans */}
                        <div className="md:col-span-8 p-5 flex flex-col justify-between gap-4">
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <h3 className="text-lg font-bold text-slate-900">{room.name}</h3>
                                <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5">
                                  <Users className="h-3.5 w-3.5" />
                                  Up to {room.maxAdults} Adults, {room.maxChildren} Children
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-slate-400 line-through">
                                  {formatCurrency(rackRateMinor)}
                                </p>
                                <p className="text-xl font-bold text-slate-900">
                                  {formatCurrency(room.baseRateMinor)}
                                </p>
                                <p className="text-[11px] text-slate-500">per night + taxes</p>
                              </div>
                            </div>

                            {/* Amenity Pills */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                                <Wifi className="h-3 w-3 text-indigo-600" /> Free Wi-Fi
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                                <Wind className="h-3 w-3 text-indigo-600" /> Air Conditioning
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" /> Free Cancellation
                              </span>
                            </div>
                          </div>

                          {/* Rate Plan Selector & Action */}
                          <div className="border-t border-slate-100 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRoom(room);
                                  setRatePlan("ROOM_ONLY");
                                }}
                                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                  isSelected && ratePlan === "ROOM_ONLY"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                Room Only
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRoom(room);
                                  setRatePlan("BREAKFAST");
                                }}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                  isSelected && ratePlan === "BREAKFAST"
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                <Coffee className="h-3 w-3" />
                                Bed &amp; Breakfast (+₹500/nt)
                              </button>
                            </div>

                            <Button
                              size="sm"
                              variant={isSelected ? "primary" : "outline"}
                              disabled={!room.isAvailable}
                              onClick={() => {
                                setSelectedRoom(room);
                                setBookingRef(null);
                                setUpiQrDataUrl(null);
                                setPaymentSubmitted(false);
                              }}
                            >
                              {isSelected ? "Selected" : "Select Room"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Sticky Booking Summary & Checkout */}
          <div className="lg:col-span-4 lg:sticky lg:top-6">
            <Card className="border-slate-200 shadow-lg">
              <CardContent className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">Your Stay Summary</h2>
                  <Badge variant="success">Direct Rate</Badge>
                </div>

                {!selectedRoom ? (
                  <p className="text-sm text-slate-500">
                    Select a room on the left to view your price breakdown and complete your reservation.
                  </p>
                ) : (
                  <>
                    <div className="space-y-1.5 text-sm">
                      <p className="font-semibold text-slate-900">{selectedRoom.name}</p>
                      <p className="text-xs text-slate-500">
                        {ratePlan === "BREAKFAST" ? "Bed & Breakfast" : "Room Only"} · {nights} night
                        {nights > 1 ? "s" : ""} · {rooms} room{rooms > 1 ? "s" : ""}
                      </p>
                      <p className="text-xs text-slate-500">
                        {checkIn} → {checkOut}
                      </p>
                    </div>

                    <div className="space-y-2 border-t border-b border-slate-100 py-3 text-sm">
                      <div className="flex justify-between text-slate-600">
                        <span>Room charges</span>
                        <span>{formatCurrency(subtotalMinor)}</span>
                      </div>
                      {promoDiscountMinor > 0 && (
                        <div className="flex justify-between text-emerald-600 font-medium">
                          <span className="inline-flex items-center gap-1">
                            <Tag className="h-3.5 w-3.5" /> Promo (DIRECT10)
                          </span>
                          <span>-{formatCurrency(promoDiscountMinor)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>Taxes &amp; GST (12%)</span>
                        <span>{formatCurrency(taxMinor)}</span>
                      </div>
                      <div className="flex justify-between text-base font-bold text-slate-900 pt-1">
                        <span>Total Payable</span>
                        <span className="text-indigo-600">{formatCurrency(totalMinor)}</span>
                      </div>
                    </div>

                    {!bookingRef ? (
                      <div className="space-y-3">
                        <Input
                          label="Full Name"
                          placeholder="e.g. Aarav Sharma"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          required
                        />
                        <Input
                          label="Email Address"
                          type="email"
                          placeholder="aarav@example.com"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          required
                        />
                        <Input
                          label="Phone Number"
                          type="tel"
                          placeholder="+91 98765 43210"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          required
                        />
                        <Button
                          className="w-full"
                          size="lg"
                          loading={submittingBooking}
                          onClick={handleProceedToPayment}
                        >
                          <QrCode className="h-4 w-4" />
                          Proceed to UPI Payment
                        </Button>
                      </div>
                    ) : paymentSubmitted ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center space-y-2">
                        <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                        <h3 className="text-sm font-semibold text-emerald-900">
                          Payment Submitted for Verification
                        </h3>
                        <p className="text-xs text-emerald-800">
                          Reference <span className="font-mono font-semibold">{bookingRef}</span>. Your
                          booking will be confirmed shortly.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center space-y-3">
                          <p className="text-xs font-medium text-slate-700">
                            Scan with any UPI app (GPay, PhonePe, Paytm)
                          </p>
                          {upiQrDataUrl && (
                            <img
                              src={upiQrDataUrl}
                              alt="UPI Payment QR Code"
                              className="mx-auto h-44 w-44 rounded-lg border border-slate-200 bg-white p-2 shadow-xs"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(upiId);
                              setCopiedUpi(true);
                              setTimeout(() => setCopiedUpi(false), 2000);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedUpi ? "Copied!" : `Copy UPI ID: ${upiId}`}
                          </button>
                        </div>

                        <form onSubmit={handleSubmitUtr} className="space-y-3">
                          <Input
                            label="Enter 12-Digit UTR / Transaction ID"
                            placeholder="e.g. 412345678901"
                            value={utrNumber}
                            onChange={(e) => setUtrNumber(e.target.value)}
                            required
                          />
                          <Button type="submit" className="w-full" loading={submittingUtr}>
                            Submit Payment Reference
                          </Button>
                        </form>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Property Details Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-5">
          <h2 className="text-lg font-semibold text-slate-900">Property Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src="/images/workspaces-bg.jpg"
                alt={propertyTitle}
                className="h-48 w-full object-cover"
              />
            </div>
            <div className="md:col-span-8 space-y-4">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900">{propertyTitle}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {propertyTitle} offers a contemporary, comfortable stay with well-appointed rooms,
                  modern amenities, and attentive hospitality tailored for both business and leisure
                  travelers. Book directly for instant confirmation and transparent pricing.
                </p>
              </div>
              <nav aria-label="Property links" className="flex flex-wrap items-center gap-5 text-sm font-medium">
                <a
                  href={websiteUrl || `/book/${propertySlug}`}
                  target={websiteUrl ? "_blank" : undefined}
                  rel={websiteUrl ? "noopener noreferrer" : undefined}
                  className="text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Home
                </a>
                <a
                  href={websiteUrl ? `${websiteUrl}#about` : `#`}
                  className="text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  About Us
                </a>
                <a
                  href={websiteUrl ? `${websiteUrl}#privacy` : `#`}
                  className="text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Privacy Policy
                </a>
                <a
                  href={websiteUrl ? `${websiteUrl}#terms` : `#`}
                  className="text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Payment Terms
                </a>
                <a
                  href={`/dashboard/${propertySlug}`}
                  className="text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Manage Bookings
                </a>
              </nav>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

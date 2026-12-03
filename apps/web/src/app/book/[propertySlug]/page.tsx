"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  BedDouble,
  Calendar,
  CheckCircle2,
  Copy,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency } from "@/lib/utils";
import { DEMO_AVAILABILITY_RESULTS } from "@/lib/demo-data";

interface RoomAvailabilityResult {
  roomTypeId: string;
  name: string;
  slug: string;
  maxAdults: number;
  maxChildren: number;
  baseRateMinor: number;
  availableRooms: number;
  isAvailable: boolean;
}

export default function HostedBookingPage() {
  const params = useParams<{ propertySlug: string }>();
  const propertySlug = params?.propertySlug ?? "hotel-baidyanatham-inn";
  const propertyTitle = propertySlug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  const [checkIn, setCheckIn] = useState("2026-12-15");
  const [checkOut, setCheckOut] = useState("2026-12-17");
  const [rooms, setRooms] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<RoomAvailabilityResult[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<RoomAvailabilityResult | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string | null>(null);
  const [upiId, setUpiId] = useState("hotelbaidyanatham@upi");

  useEffect(() => {
    if (!propertySlug) return;
    fetch(`/api/v1/widget/config?propertySlug=${encodeURIComponent(propertySlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data?.upiId) {
          setUpiId(json.data.upiId);
        }
      })
      .catch(() => {
        // Keep fallback UPI ID if config endpoint is unavailable
      });
  }, [propertySlug]);
  const [utrNumber, setUtrNumber] = useState("");
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const nights = Math.max(
    1,
    Math.round(
      (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)
    ) || 1
  );

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSelectedRoom(null);
    setHasSearched(true);
    try {
      const res = await fetch(
        `/api/v1/availability?propertySlug=${encodeURIComponent(propertySlug)}&checkIn=${checkIn}&checkOut=${checkOut}&rooms=${rooms}`
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to search availability");
        setResults([]);
      } else {
        setResults(json.data?.roomTypes ?? []);
      }
    } catch {
      setError("Network error while checking availability");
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
      const totalMinor = Math.round(selectedRoom.baseRateMinor * nights * rooms * 1.12);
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
            adults: rooms * 2,
            children: 0,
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
          setError(firstFieldError ? `${json.error ?? "Validation failed"} (${firstFieldError})` : (json.error ?? "Could not create booking. Please try again."));
          return;
        }
        ref = json.data?.reference ?? ref;
      }

      setBookingRef(ref);
      const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(propertyTitle)}&am=${totalInr}&cu=INR&tn=${encodeURIComponent(ref)}`;
      setUpiQrDataUrl(`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUrl)}`);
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Guest-facing Hospitality Header */}
      <header className="bg-[#0B1120] text-white">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-4 sm:px-6 py-10">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Official Direct Booking
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              {propertyTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Instant confirmation • Transparent pricing • No hidden fees
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs text-slate-200">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Best Rate Guaranteed</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 -mt-6 pb-16 space-y-8">
        {/* Search Bar */}
        <Card className="shadow-lg border-slate-200/90">
          <CardContent className="p-5 sm:p-6">
            <form
              onSubmit={handleSearch}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
            >
              <Input
                label="Check-in Date"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
              />
              <Input
                label="Check-out Date"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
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
              <Button type="submit" size="lg" loading={loading} className="w-full">
                <Calendar className="h-4 w-4" />
                Check Availability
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

        {/* Results */}
        {!hasSearched ? (
          <EmptyState
            icon={BedDouble}
            title="Select your dates to view available rooms"
            description="Choose your check-in and check-out dates above to see live room availability and rates."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setHasSearched(true);
                  setError(null);
                  setResults(DEMO_AVAILABILITY_RESULTS);
                }}
              >
                Load Demo Rooms
              </Button>
            }
          />
        ) : results.length === 0 && !loading ? (
          <EmptyState
            icon={BedDouble}
            title="No rooms available for these dates"
            description="Try adjusting your check-in/check-out dates or load demo rooms to preview the booking flow."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setError(null);
                  setResults(DEMO_AVAILABILITY_RESULTS);
                }}
              >
                Load Demo Rooms
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 space-y-4">
              {results.map((room) => {
                const isSelected = selectedRoom?.roomTypeId === room.roomTypeId;
                return (
                  <Card
                    key={room.roomTypeId}
                    className={`transition-all ${
                      isSelected ? "ring-2 ring-indigo-600 border-indigo-600" : ""
                    }`}
                  >
                    <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900">{room.name}</h3>
                          <Badge variant={room.isAvailable ? "success" : "danger"}>
                            {room.isAvailable ? `${room.availableRooms} left` : "Sold Out"}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            Up to {room.maxAdults} Adults, {room.maxChildren} Children
                          </span>
                          <span>•</span>
                          <span>Free cancellation options</span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                        <div className="text-left sm:text-right">
                          <p className="text-lg font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(room.baseRateMinor)}
                          </p>
                          <p className="text-[11px] text-slate-500">per night • excl. taxes</p>
                        </div>
                        <Button
                          type="button"
                          variant={isSelected ? "secondary" : "primary"}
                          size="sm"
                          disabled={!room.isAvailable}
                          onClick={() => setSelectedRoom(room)}
                        >
                          {isSelected ? "Selected" : "Select Room"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Booking Summary Sidebar */}
            <Card className="sticky top-6">
              <CardContent className="p-5 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">Reservation Summary</h3>
                {!selectedRoom ? (
                  <p className="text-xs text-slate-500">
                    Select a room category to review pricing and enter guest details.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1.5 border border-slate-100">
                      <p className="font-semibold text-slate-900">{selectedRoom.name}</p>
                      <p className="text-slate-600">
                        {checkIn} → {checkOut} ({nights} {nights === 1 ? "night" : "nights"})
                      </p>
                      <p className="text-slate-600">
                        {rooms} {rooms === 1 ? "room" : "rooms"}
                      </p>
                    </div>

                    <div className="space-y-1.5 text-xs border-b border-slate-100 pb-3">
                      <div className="flex justify-between text-slate-600">
                        <span>Room subtotal</span>
                        <span className="font-medium text-slate-900 tabular-nums">
                          {formatCurrency(selectedRoom.baseRateMinor * nights * rooms)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Estimated taxes (12%)</span>
                        <span className="font-medium text-slate-900 tabular-nums">
                          {formatCurrency(Math.round(selectedRoom.baseRateMinor * nights * rooms * 0.12))}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-semibold text-slate-900 pt-1">
                        <span>Total</span>
                        <span className="tabular-nums">
                          {formatCurrency(Math.round(selectedRoom.baseRateMinor * nights * rooms * 1.12))}
                        </span>
                      </div>
                    </div>

                    {paymentSubmitted ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2 text-xs text-emerald-900">
                        <div className="flex items-center gap-2 font-semibold text-sm">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          Payment Submitted for Verification
                        </div>
                        <p>
                          Booking Reference: <span className="font-mono font-semibold">{bookingRef}</span>
                        </p>
                        <p>
                          UTR: <span className="font-mono font-semibold">{utrNumber}</span>
                        </p>
                        <p className="text-emerald-700">
                          Hotel staff will verify your UPI payment and confirm your reservation shortly.
                        </p>
                      </div>
                    ) : upiQrDataUrl && bookingRef ? (
                      <form onSubmit={handleSubmitUtr} className="space-y-3 border-t border-slate-100 pt-3">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                          <QrCode className="h-4 w-4 text-indigo-600" />
                          Scan & Pay via UPI
                        </div>
                        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3">
                          <img src={upiQrDataUrl} alt="UPI Payment QR Code" className="h-44 w-44" />
                          <p className="mt-2 text-[11px] text-slate-500">
                            Ref: <span className="font-mono font-semibold text-slate-800">{bookingRef}</span>
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(upiId);
                              setCopiedUpi(true);
                              setTimeout(() => setCopiedUpi(false), 2000);
                            }}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                          >
                            <Copy className="h-3 w-3" />
                            {copiedUpi ? "Copied!" : `Copy UPI ID: ${upiId}`}
                          </button>
                        </div>
                        <Input
                          label="UPI Transaction / UTR ID"
                          placeholder="e.g. 432198765432"
                          value={utrNumber}
                          onChange={(e) => setUtrNumber(e.target.value)}
                          required
                        />
                        <Button
                          type="submit"
                          className="w-full"
                          loading={submittingUtr}
                          disabled={utrNumber.trim().length < 6}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          I have paid — Submit UTR
                        </Button>
                      </form>
                    ) : (
                      <div className="space-y-3">
                        <Input
                          label="Guest Full Name"
                          placeholder="Aarav Sharma"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                        />
                        <Input
                          label="Email Address"
                          type="email"
                          placeholder="aarav@example.com"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                        />
                        <Input
                          label="Phone Number"
                          type="tel"
                          placeholder="+91 98765 43210"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                        />
                        <Button
                          type="button"
                          className="w-full"
                          loading={submittingBooking}
                          onClick={handleProceedToPayment}
                          disabled={!guestName.trim() || !guestEmail.trim()}
                        >
                          <QrCode className="h-4 w-4" />
                          Proceed to UPI Payment
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

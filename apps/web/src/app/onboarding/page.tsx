"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  Palette,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

export default function OnboardingWizardPage() {
  const [hotelName, setHotelName] = useState("");
  const [slug, setSlug] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currency, setCurrency] = useState("INR");
  const [contactEmail, setContactEmail] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [roomName, setRoomName] = useState("Deluxe Room");
  const [roomCount, setRoomCount] = useState(10);
  const [roomPriceInr, setRoomPriceInr] = useState(3500);
  const [primaryColor, setPrimaryColor] = useState("#4f46e5");
  const [allowedOrigin, setAllowedOrigin] = useState("");
  const [inviteEmails, setInviteEmails] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; slug?: string } | null>(null);

  function validateForm(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!hotelName.trim()) nextErrors.hotelName = "Property name is required.";
    if (!slug.trim()) nextErrors.slug = "URL slug is required.";
    else if (!/^[a-z0-9-]+$/.test(slug.trim())) {
      nextErrors.slug = "Slug may only contain lowercase letters, numbers, and hyphens.";
    }
    if (contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      nextErrors.contactEmail = "Enter a valid email address.";
    }
    if (!contactEmail.trim() || !contactEmail.includes("@")) {
      nextErrors.contactEmail = "Valid Hotel Manager Email is required";
    }
    if (allowedOrigin.trim() && !allowedOrigin.startsWith("http")) {
      nextErrors.allowedOrigin = "Origin must start with http:// or https://";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    setResult(null);
    try {
      const tenantRes = await fetch("/api/v1/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: hotelName.trim(),
          slug: slug.trim(),
          email: contactEmail.trim(),
          websiteUrl: websiteUrl.trim(),
          logoUrl: logoUrl.trim(),
          primaryColor,
          timezone,
          currency,
          rooms: roomName.trim()
            ? [
                {
                  name: roomName.trim(),
                  totalRooms: Math.max(1, Number(roomCount) || 10),
                  baseRateInr: Math.max(100, Number(roomPriceInr) || 3500),
                  maxAdults: 2,
                },
              ]
            : undefined,
        }),
      });
      const rawText = await tenantRes.text();
      let tenantJson: { data?: { name?: string; slug?: string }; error?: string } = {};
      try {
        tenantJson = rawText ? JSON.parse(rawText) : {};
      } catch {
        // Non-JSON response from server
      }
      if (!tenantRes.ok) {
        const fallbackDetail = rawText ? `: ${rawText.slice(0, 180)}` : "";
        await fetch("/api/v1/auth/send-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertySlug: slug.trim(),
          propertyName: hotelName.trim(),
          managerEmail: contactEmail.trim(),
        }),
      });
      setResult({
          ok: false,
          message:
            tenantJson.error ||
            `Failed to provision tenant (HTTP ${tenantRes.status})${fallbackDetail}`,
        });
        return;
      }
      await fetch("/api/v1/auth/send-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertySlug: slug.trim(),
          propertyName: hotelName.trim(),
          managerEmail: contactEmail.trim(),
        }),
      });
      setResult({
        ok: true,
        message: `Property "${tenantJson.data?.name ?? hotelName.trim()}" onboarded successfully.`,
        slug: tenantJson.data?.slug ?? slug.trim(),
      });
    } catch {
      await fetch("/api/v1/auth/send-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertySlug: slug.trim(),
          propertyName: hotelName.trim(),
          managerEmail: contactEmail.trim(),
        }),
      });
      setResult({ ok: false, message: "Network error while submitting onboarding." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-900 flex flex-col">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-br from-slate-950/80 via-indigo-950/70 to-slate-900/75"
      />

      <header className="relative z-10 border-b border-indigo-100/80 bg-gradient-to-r from-indigo-50/95 via-white/95 to-slate-50/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white shadow-xs">
              HF
            </div>
            <div>
              <span className="block text-sm font-semibold text-slate-900">HotelFlow</span>
              <span className="block text-[11px] text-slate-500">Property Onboarding</span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
            >
              Platform Admin
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Exit
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="space-y-1.5 text-white">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Onboard Your Property
          </h1>
          <p className="text-sm sm:text-base text-slate-200">
            Complete your hotel details, initial room category, branding, and domain in one step.
          </p>
        </div>

        {result && (
          <div
            role="status"
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 text-sm shadow-lg ${
              result.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {result.ok ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
              )}
              <span className="font-medium">{result.message}</span>
            </div>
            {result.ok && result.slug && (
              <div className="flex items-center gap-2">
                <Link href={`/dashboard/${result.slug}`}>
                  <Button size="sm">Open Hotel Dashboard</Button>
                </Link>
                <Link href={`/book/${result.slug}`}>
                  <Button size="sm" variant="outline">
                    View Booking Page
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Property & Room Setup */}
          <Card className="bg-white/95 backdrop-blur-md shadow-xl">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-indigo-600" />
                <div>
                  <CardTitle>Property &amp; Room Setup</CardTitle>
                  <CardDescription>Basic hotel details and initial room category</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Property Name"
                placeholder="Hotel Baidyanatham Inn"
                value={hotelName}
                error={errors.hotelName}
                onChange={(e) => {
                  const val = e.target.value;
                  setHotelName(val);
                  if (
                    !slug ||
                    slug ===
                      hotelName
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, "")
                  ) {
                    setSlug(
                      val
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, "")
                    );
                  }
                }}
                required
              />
              <Input
                label="Property Id"
                placeholder="hotel-baidyanatham-inn"
                value={slug}
                error={errors.slug}
                hint="Used for /book/[slug] and /dashboard/[slug]"
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                required
              />
              <Input
                label="Initial Room Category"
                placeholder="Deluxe Room"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Total Rooms"
                  type="number"
                  min={1}
                  max={500}
                  value={roomCount}
                  onChange={(e) => setRoomCount(Math.max(1, Number(e.target.value) || 1))}
                />
                <Input
                  label="Price / Night (₹)"
                  type="number"
                  min={100}
                  value={roomPriceInr}
                  onChange={(e) => setRoomPriceInr(Math.max(100, Number(e.target.value) || 100))}
                />
              </div>
              <Input
                label="Timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              />
              <Input
                label="Default Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              />
            </CardContent>
          </Card>

          {/* Section 2: Branding & Contact */}
          <Card className="bg-white/95 backdrop-blur-md shadow-xl">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Palette className="h-5 w-5 text-indigo-600" />
                <div>
                  <CardTitle>Branding &amp; Contact</CardTitle>
                  <CardDescription>Website, logo, and theme color</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Hotel Website URL"
                type="url"
                placeholder="https://thevaishnavihotels.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
              />
              <Input
                label="Hotel Logo URL"
                type="url"
                placeholder="https://thevaishnavihotels.com/logo.png"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
              />
              <Input
                label="Support Contact Email"
                type="email"
                placeholder="reservations@hotel.com"
                value={contactEmail}
                error={errors.contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Brand Primary Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-md border border-slate-300 bg-white p-0.5"
                  />
                  <span className="text-xs font-mono text-slate-600">{primaryColor}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Domains & Team Access */}
          <Card className="bg-white/95 backdrop-blur-md shadow-xl">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Globe className="h-5 w-5 text-indigo-600" />
                <div>
                  <CardTitle>Domains &amp; Team Access</CardTitle>
                  <CardDescription>Widget origin and optional staff invitations</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Allowed Widget Origin"
                placeholder="https://www.yourhotel.com"
                value={allowedOrigin}
                error={errors.allowedOrigin}
                hint="Website domain where your booking widget will be embedded"
                onChange={(e) => setAllowedOrigin(e.target.value)}
              />
              <Input
                label="Invite Team Members (comma-separated emails)"
                placeholder="manager@hotel.com, frontdesk@hotel.com"
                value={inviteEmails}
                onChange={(e) => setInviteEmails(e.target.value)}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" loading={submitting}>
              Complete Onboarding
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}

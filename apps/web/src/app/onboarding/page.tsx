"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Globe,
  Palette,
  Users,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";

const STEPS = [
  { id: 0, title: "Property Info", subtitle: "Basic hotel details", icon: Building2 },
  { id: 1, title: "Branding & Settings", subtitle: "Theme & contact", icon: Palette },
  { id: 2, title: "Domains & Widget", subtitle: "Allowed origins", icon: Globe },
  { id: 3, title: "Review & Launch", subtitle: "Team & confirm", icon: Users },
] as const;

export default function OnboardingWizardPage() {
  const [step, setStep] = useState(0);
  const [hotelName, setHotelName] = useState("");
  const [slug, setSlug] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currency, setCurrency] = useState("INR");
  const [contactEmail, setContactEmail] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#4f46e5");
  const [allowedOrigin, setAllowedOrigin] = useState("");
  const [inviteEmails, setInviteEmails] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; slug?: string } | null>(null);

  function validateStep(currentStep: number): boolean {
    const nextErrors: Record<string, string> = {};
    if (currentStep === 0) {
      if (!hotelName.trim()) nextErrors.hotelName = "Property name is required.";
      if (!slug.trim()) nextErrors.slug = "URL slug is required.";
      else if (!/^[a-z0-9-]+$/.test(slug.trim())) {
        nextErrors.slug = "Slug may only contain lowercase letters, numbers, and hyphens.";
      }
    }
    if (currentStep === 1 && contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      nextErrors.contactEmail = "Enter a valid email address.";
    }
    if (currentStep === 2 && allowedOrigin.trim() && !allowedOrigin.startsWith("http")) {
      nextErrors.allowedOrigin = "Origin must start with http:// or https://";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleNext() {
    if (validateStep(step)) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
    }
  }

  async function handleSubmit() {
    if (!validateStep(0) || !validateStep(1) || !validateStep(2)) return;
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
          primaryColor,
          timezone,
          currency,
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
        setResult({
          ok: false,
          message:
            tenantJson.error ||
            `Failed to provision tenant (HTTP ${tenantRes.status})${fallbackDetail}`,
        });
        return;
      }
      setResult({
        ok: true,
        message: `Tenant "${tenantJson.data?.name ?? hotelName.trim()}" provisioned successfully.`,
        slug: tenantJson.data?.slug ?? slug.trim(),
      });
    } catch {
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
            Set up your hotel profile, branding, booking domain, and team access in minutes.
          </p>
        </div>

        {/* Progress Stepper */}
        <nav aria-label="Onboarding progress" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isCurrent = s.id === step;
            const isDone = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => s.id < step && setStep(s.id)}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all backdrop-blur-md ${
                  isCurrent
                    ? "border-indigo-400 bg-white shadow-lg"
                    : isDone
                      ? "border-emerald-300/80 bg-white/95 hover:bg-white"
                      : "border-white/20 bg-white/80 opacity-90"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                    isCurrent
                      ? "bg-indigo-600 text-white"
                      : isDone
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">{s.title}</p>
                  <p className="truncate text-[11px] text-slate-500">{s.subtitle}</p>
                </div>
              </button>
            );
          })}
        </nav>

        {result && (
          <div
            role="status"
            className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
              result.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            {result.ok ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            )}
            <div className="flex-1">
              <p className="font-medium">{result.message}</p>
              {result.ok && result.slug && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link
                    href={`/dashboard/${result.slug}`}
                    className="inline-flex items-center rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                  >
                    Open Hotel Dashboard →
                  </Link>
                  <Link
                    href="/admin"
                    className="inline-flex items-center rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50"
                  >
                    View in Platform Admin
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{STEPS[step].title}</CardTitle>
            <CardDescription>{STEPS[step].subtitle}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {step === 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Property Name"
                  placeholder="Hotel Baidyanatham Inn"
                  value={hotelName}
                  error={errors.hotelName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHotelName(val);
                    if (!slug || slug === hotelName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")) {
                      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
                    }
                  }}
                />
                <Input
                  label="URL Slug"
                  placeholder="hotel-baidyanatham-inn"
                  value={slug}
                  error={errors.slug}
                  hint="Used for /book/[slug] and /dashboard/[slug]"
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                />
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
              </div>
            )}

            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Reservations Contact Email"
                  type="email"
                  placeholder="reservations@hotel.com"
                  value={contactEmail}
                  error={errors.contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Brand Primary Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-9 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                    />
                    <span className="font-mono text-xs text-slate-600">{primaryColor}</span>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <Input
                  label="Allowed Widget Origin (CORS)"
                  placeholder="https://www.yourhotel.com"
                  value={allowedOrigin}
                  error={errors.allowedOrigin}
                  hint="The domain where your embedded booking widget will be hosted."
                  onChange={(e) => setAllowedOrigin(e.target.value)}
                />
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                  <p className="font-medium text-slate-900">Hosted Booking Page</p>
                  <p className="mt-1">
                    Your property will also receive a dedicated hosted booking URL at{" "}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-indigo-600">
                      /book/{slug || "your-hotel-slug"}
                    </code>
                  </p>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <Input
                  label="Invite Team Members (comma-separated emails)"
                  placeholder="manager@hotel.com, frontdesk@hotel.com"
                  value={inviteEmails}
                  onChange={(e) => setInviteEmails(e.target.value)}
                />
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">Onboarding Summary</span>
                    <Badge variant="indigo">Ready to Provision</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-slate-600">
                    <div>
                      <span className="text-slate-400">Property:</span>{" "}
                      <span className="font-medium text-slate-900">{hotelName || "—"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Slug:</span>{" "}
                      <span className="font-mono text-slate-900">{slug || "—"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Timezone:</span>{" "}
                      <span className="text-slate-900">{timezone}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Currency:</span>{" "}
                      <span className="text-slate-900">{currency}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0 || submitting}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              {step < STEPS.length - 1 ? (
                <Button type="button" onClick={handleNext}>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="button" onClick={handleSubmit} loading={submitting}>
                  Complete Onboarding
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

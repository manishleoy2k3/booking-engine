"use client";

import { useState } from "react";
import Link from "next/link";

const STEPS = [
  "Hotel Profile",
  "Branding & Widget",
  "Domains & Origins",
  "Team Invitations",
] as const;

export default function OnboardingWizardPage() {
  const [step, setStep] = useState(0);
  const [hotelName, setHotelName] = useState("");
  const [slug, setSlug] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currency, setCurrency] = useState("INR");
  const [primaryColor, setPrimaryColor] = useState("#0f172a");
  const [allowedOrigin, setAllowedOrigin] = useState("");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <span className="font-semibold text-lg tracking-tight">Hotel Onboarding Wizard</span>
          <Link href="/" className="text-sm text-slate-600 hover:text-slate-900">
            Back to Home
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <nav aria-label="Onboarding progress" className="grid grid-cols-4 gap-2">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`p-3 rounded-lg border text-left text-xs font-medium transition-colors ${
                idx === step
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="block opacity-70">Step {idx + 1}</span>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Hotel Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-sm">
                  <span className="text-slate-700 font-medium">Property Name</span>
                  <input
                    type="text"
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    placeholder="Hotel Baidyanatham Inn"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-700 font-medium">URL Slug</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="hotel-baidyanatham-inn"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-700 font-medium">Timezone</span>
                  <input
                    type="text"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-slate-700 font-medium">Currency</span>
                  <input
                    type="text"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Branding &amp; Widget Appearance</h2>
              <label className="block text-sm max-w-xs">
                <span className="text-slate-700 font-medium">Primary Brand Color</span>
                <div className="mt-1 flex items-center gap-3">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-9 w-12 rounded border border-slate-300"
                  />
                  <span className="text-sm font-mono text-slate-600">{primaryColor}</span>
                </div>
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Allowed Website Origins</h2>
              <label className="block text-sm">
                <span className="text-slate-700 font-medium">Website Origin</span>
                <input
                  type="url"
                  value={allowedOrigin}
                  onChange={(e) => setAllowedOrigin(e.target.value)}
                  placeholder="https://www.hotelbaidyanatham.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Team Invitations</h2>
              <p className="text-sm text-slate-600">
                Invite Property Managers and Receptionists via{" "}
                <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                  POST /api/v1/properties/:id/invitations
                </code>
                .
              </p>
            </div>
          )}

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={step === STEPS.length - 1}
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

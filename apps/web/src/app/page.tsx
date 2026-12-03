import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CreditCard,
  Globe,
  Layers,
  LayoutDashboard,
  Lock,
  PlugZap,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

const WORKSPACES = [
  {
    title: "Platform Admin",
    description: "Manage tenants, subscriptions, platform settings and audit logs.",
    href: "/admin",
    tag: "Super Admin",
    icon: ShieldCheck,
  },
  {
    title: "Hotel Admin",
    description: "Manage reservations, room inventory, availability, payments and hotel operations.",
    href: "/dashboard/hotel-baidyanatham-inn",
    tag: "Operations",
    icon: LayoutDashboard,
  },
  {
    title: "Hotel Onboarding",
    description: "Configure property profile, branding, domains and team access.",
    href: "/onboarding",
    tag: "Setup Wizard",
    icon: Building2,
  },
  {
    title: "Guest Booking Engine",
    description: "Preview the guest-facing booking experience and direct reservation flow.",
    href: "/book/hotel-baidyanatham-inn",
    tag: "Direct Booking",
    icon: CalendarCheck,
  },
] as const;

const CAPABILITIES = [
  {
    title: "Multi-tenant architecture",
    description: "Strict tenant isolation with property-level configuration, domains, and role-based access.",
    icon: Layers,
  },
  {
    title: "Real-time inventory management",
    description: "Date-wise room availability, rate plans, and atomic inventory locking to prevent overbooking.",
    icon: Sparkles,
  },
  {
    title: "Direct booking engine",
    description: "Hosted reservation flow and lightweight embeddable widget for any hotel website.",
    icon: Globe,
  },
  {
    title: "Payment integration",
    description: "Per-property Razorpay merchant accounts and UPI QR manual verification workflows.",
    icon: CreditCard,
  },
  {
    title: "Booking management",
    description: "End-to-end reservation lifecycle tracking from pending payment to confirmed check-in.",
    icon: Lock,
  },
  {
    title: "Future integration readiness",
    description: "Clean versioned REST APIs built to connect with channel managers, PMS, and webhooks.",
    icon: PlugZap,
  },
] as const;

const PREVIEW_OCCUPANCY = [
  { day: "Mon", pct: 68 },
  { day: "Tue", pct: 74 },
  { day: "Wed", pct: 82 },
  { day: "Thu", pct: 79 },
  { day: "Fri", pct: 92 },
  { day: "Sat", pct: 96 },
  { day: "Sun", pct: 85 },
];

export default async function HomePage() {
  const { actor, memberships } = await getSessionContext();

  if (actor?.isSuperAdmin) {
    redirect("/admin");
  }

  if (actor && memberships.length > 0) {
    const activeMembership = memberships.find((m) => m.status === "ACTIVE") ?? memberships[0];
    const property = await prisma.property.findFirst({
      where: { tenantId: activeMembership.tenantId },
      select: { slug: true },
    });
    if (property) {
      redirect(`/dashboard/${property.slug}`);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 flex flex-col">
      {/* Slim Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <BrandLogo />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-slate-200/80 bg-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 py-1 text-[11px] font-semibold tracking-wider text-indigo-700 uppercase">
                  Hotel Management Platform
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-slate-900 leading-[1.15]">
                  Everything your hotel needs. One platform.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Manage reservations, room inventory, payments and direct bookings from one intelligent workspace.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/dashboard/hotel-baidyanatham-inn"
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                  >
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#workspaces"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                  >
                    Explore Platform
                  </a>
                </div>
              </div>

              {/* Right Column: Dashboard Preview */}
              <div className="lg:col-span-6">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 shadow-sm">
                  <div className="rounded-lg border border-slate-200/90 bg-white overflow-hidden">
                    {/* Preview Top Bar */}
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 bg-slate-50/60">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-indigo-500" />
                        <span className="text-xs font-medium text-slate-700">
                          Hotel Baidyanatham Inn
                        </span>
                      </div>
                      <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        Preview · Sample Data
                      </span>
                    </div>

                    <div className="p-4 space-y-4">
                      {/* KPI Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                          <p className="text-[11px] font-medium text-slate-500">Bookings</p>
                          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">128</p>
                        </div>
                        <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                          <p className="text-[11px] font-medium text-slate-500">Occupancy</p>
                          <p className="mt-1 text-lg font-semibold tabular-nums text-indigo-600">84%</p>
                        </div>
                        <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                          <p className="text-[11px] font-medium text-slate-500">Arrivals</p>
                          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">14</p>
                        </div>
                        <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                          <p className="text-[11px] font-medium text-slate-500">Revenue</p>
                          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">₹4.2L</p>
                        </div>
                      </div>

                      {/* Availability & Recent Reservations */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-lg border border-slate-200/80 bg-slate-50/40 p-3">
                          <div className="flex items-center justify-between mb-2.5">
                            <span className="text-xs font-medium text-slate-700">7-Day Occupancy</span>
                            <span className="text-[11px] text-slate-500">This week</span>
                          </div>
                          <div className="flex items-end justify-between gap-1.5 h-20 pt-2">
                            {PREVIEW_OCCUPANCY.map((item) => (
                              <div key={item.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                                <div
                                  className="w-full rounded-t-sm bg-indigo-500/85"
                                  style={{ height: `${item.pct}%` }}
                                />
                                <span className="text-[10px] text-slate-500">{item.day}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-200/80 bg-slate-50/40 p-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-slate-700">Recent Reservations</span>
                            <span className="text-[11px] text-indigo-600 font-medium">Live view</span>
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between rounded-md bg-white px-2.5 py-1.5 border border-slate-100">
                              <div>
                                <p className="font-medium text-slate-800">Aarav Sharma</p>
                                <p className="text-[10px] text-slate-500">Deluxe Room · 2 nights</p>
                              </div>
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                Confirmed
                              </span>
                            </div>
                            <div className="flex items-center justify-between rounded-md bg-white px-2.5 py-1.5 border border-slate-100">
                              <div>
                                <p className="font-medium text-slate-800">Priya Nair</p>
                                <p className="text-[10px] text-slate-500">Executive Suite · 3 nights</p>
                              </div>
                              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
                                Pending UPI
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workspace Selection */}
        <section id="workspaces" className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-16">
          <div className="max-w-2xl mb-8">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
              Workspaces
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Select an application workspace to manage platform tenants, hotel operations, onboarding, or guest bookings.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {WORKSPACES.map((ws) => {
              const Icon = ws.icon;
              return (
                <Link
                  key={ws.href}
                  href={ws.href}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 transition-all hover:border-indigo-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-600 transition-colors group-hover:border-indigo-200 group-hover:bg-indigo-50">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {ws.tag}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {ws.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        {ws.description}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-indigo-600">
                    <span>Open workspace</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Product Capabilities */}
        <section className="border-t border-slate-200/80 bg-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-16">
            <div className="max-w-2xl mb-8">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                Built for modern hospitality operations
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Core infrastructure designed for reliability, multi-property scale, and direct revenue.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div key={cap.title} className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-indigo-600 shrink-0" />
                      <h3 className="text-sm font-semibold text-slate-900">{cap.title}</h3>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed pl-6.5">
                      {cap.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 sm:px-6 py-6">
          <BrandLogo />

          <div className="text-xs text-slate-500">
            © {new Date().getFullYear()} HotelFlow. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

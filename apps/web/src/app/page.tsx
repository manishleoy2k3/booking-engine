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
    <div className="min-h-screen bg-slate-950 text-slate-900 flex flex-col">
      {/* Slim Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-indigo-100/80 bg-gradient-to-r from-indigo-50/95 via-white/95 to-slate-50/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <BrandLogo />
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-3">
            <a
              href="#workspaces"
              className="hidden md:inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-slate-900"
            >
              Workspaces
            </a>
            <a
              href="#capabilities"
              className="hidden md:inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-slate-900"
            >
              Capabilities
            </a>
            <Link
              href="/dashboard/hotel-baidyanatham-inn"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-indigo-600" />
              <span>Hotel Login</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs sm:text-sm font-medium text-white shadow-2xs transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin Login</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/80 bg-slate-950">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-900/35 to-transparent"
          />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-300/30 bg-indigo-500/20 px-3 py-1 text-[11px] font-semibold tracking-wider text-indigo-200 uppercase backdrop-blur-sm">
                  Hotel Management Platform
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-white leading-[1.15]">
                  Everything your hotel needs. One platform.
                </h1>

                <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
                  Manage reservations, room inventory, payments and direct bookings from one intelligent workspace.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/dashboard/hotel-baidyanatham-inn"
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    Open Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#workspaces"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20 hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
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
        <section
          id="workspaces"
          className="relative overflow-hidden bg-gradient-to-b from-slate-100 via-indigo-50/60 to-slate-100"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-100"
            style={{ backgroundImage: "url('/images/workspaces-bg.jpg')" }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-950/15 to-slate-950/30"
          />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-16">
            <div className="max-w-2xl mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-sm">
                Workspaces
              </h2>
              <p className="mt-2 text-base sm:text-lg text-white/95 drop-shadow-xs">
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
                    className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white/90 backdrop-blur-sm p-5 shadow-xs transition-all hover:border-indigo-300 hover:bg-white hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50/70 text-indigo-600 transition-colors group-hover:border-indigo-200 group-hover:bg-indigo-100/80">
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
          </div>
        </section>

        {/* Product Capabilities */}
        <section
          id="capabilities"
          className="relative overflow-hidden border-t border-slate-800 bg-slate-900 text-white"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-90"
            style={{ backgroundImage: "url('/images/capabilities-bg.jpg')" }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-indigo-950/75 via-slate-900/50 to-indigo-950/65"
          />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-16">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Built for modern hospitality operations
              </h2>
              <p className="mt-2 text-base sm:text-lg text-slate-100">
                Core infrastructure designed for reliability, multi-property scale, and direct revenue.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="rounded-xl border border-white/60 bg-white/95 p-6 shadow-lg backdrop-blur-md space-y-3 transition-transform hover:-translate-y-0.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                        {cap.title}
                      </h3>
                    </div>
                    <p className="text-[15px] text-slate-600 leading-relaxed">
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
      <footer className="relative overflow-hidden border-t border-slate-800 bg-slate-950 text-slate-300">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-75"
          style={{ backgroundImage: "url('/images/footer-bg.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-indigo-950/60 to-slate-950/75"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-white/10">
            <div className="lg:col-span-2 space-y-3">
              <div className="inline-flex rounded-lg bg-white/95 px-3 py-1.5 shadow-xs">
                <BrandLogo />
              </div>
              <p className="text-sm text-slate-300 max-w-sm leading-relaxed">
                Multi-tenant hotel management and direct booking platform built for modern hospitality teams.
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Portals &amp; Login
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/admin" className="text-slate-300 hover:text-white transition-colors">
                    Admin Login
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/hotel-baidyanatham-inn"
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    Hotel Login
                  </Link>
                </li>
                <li>
                  <Link href="/onboarding" className="text-slate-300 hover:text-white transition-colors">
                    Hotel Onboarding
                  </Link>
                </li>
                <li>
                  <Link
                    href="/book/hotel-baidyanatham-inn"
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    Guest Booking Engine
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Platform
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#workspaces" className="text-slate-300 hover:text-white transition-colors">
                    Workspaces
                  </a>
                </li>
                <li>
                  <a href="#capabilities" className="text-slate-300 hover:text-white transition-colors">
                    Capabilities
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} HotelFlow. All rights reserved.</span>
            <span>Hospitality Operations &amp; Direct Booking Infrastructure</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

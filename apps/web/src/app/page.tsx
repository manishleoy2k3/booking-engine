import Link from "next/link";

const MODULES = [
  {
    title: "Platform Super Admin",
    desc: "Onboard tenants, manage subscription plans, and inspect immutable audit logs.",
    href: "/admin",
    badge: "SaaS Control",
  },
  {
    title: "Hotel Onboarding Wizard",
    desc: "Configure property profile, branding, allowed origins, and team invitations.",
    href: "/onboarding",
    badge: "4-Step Setup",
  },
  {
    title: "Hotel Admin Dashboard",
    desc: "Monitor arrivals, reservations, availability calendar, payments, and widget code.",
    href: "/dashboard/hotel-baidyanatham-inn",
    badge: "Pilot Property",
  },
  {
    title: "Hosted Booking Engine",
    desc: "Mobile-first guest search, real-time availability, and Razorpay checkout.",
    href: "/book/hotel-baidyanatham-inn",
    badge: "Guest Facing",
  },
];

export default function HomePage() {
  const productName = process.env.NEXT_PUBLIC_PRODUCT_NAME || "HotelFlow";

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 text-slate-900">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
              HF
            </div>
            <span className="font-semibold text-lg tracking-tight">{productName}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/api/v1/health"
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              API v1 Health
            </Link>
            <Link
              href="/admin"
              className="text-sm font-medium px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
            >
              Open Admin
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-16 space-y-12">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
            Multi-Tenant Hotel Booking Engine SaaS
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
            Direct bookings, inventory &amp; payments for every hotel.
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            Centralized multi-tenant booking engine with date-wise inventory locking, per-property
            Razorpay merchant accounts, and an embeddable JavaScript widget.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {MODULES.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-lg text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {m.title}
                  </h2>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {m.badge}
                  </span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{m.desc}</p>
              </div>
              <div className="text-sm font-medium text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                Open module →
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

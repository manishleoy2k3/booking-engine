import Link from "next/link";

const MODULES = [
  {
    title: "Platform Super Admin",
    desc: "Onboard tenants, manage subscription plans, and inspect immutable audit logs.",
    href: "/admin",
    badge: "SaaS Control",
    accent: "from-indigo-500 to-violet-600",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    linkClass: "text-indigo-600",
  },
  {
    title: "Hotel Onboarding Wizard",
    desc: "Configure property profile, branding, allowed origins, and team invitations.",
    href: "/onboarding",
    badge: "4-Step Setup",
    accent: "from-emerald-500 to-teal-600",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    linkClass: "text-emerald-600",
  },
  {
    title: "Hotel Admin Dashboard",
    desc: "Monitor arrivals, reservations, availability calendar, payments, and widget code.",
    href: "/dashboard/hotel-baidyanatham-inn",
    badge: "Pilot Property",
    accent: "from-amber-500 to-orange-600",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    linkClass: "text-amber-600",
  },
  {
    title: "Hosted Booking Engine",
    desc: "Mobile-first guest search, real-time availability, and Razorpay checkout.",
    href: "/book/hotel-baidyanatham-inn",
    badge: "Guest Facing",
    accent: "from-rose-500 to-pink-600",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    linkClass: "text-rose-600",
  },
];

export default function HomePage() {
  const productName = process.env.NEXT_PUBLIC_PRODUCT_NAME || "HotelFlow";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-indigo-900/20 bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-950 text-white sticky top-0 z-10 shadow-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              HF
            </div>
            <span className="font-bold text-lg tracking-tight">{productName}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/api/v1/health"
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 hover:bg-emerald-500/30 transition-colors"
            >
              ● API v1 Health
            </Link>
            <Link
              href="/admin"
              className="text-sm font-medium px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 text-white hover:from-indigo-400 hover:to-violet-400 shadow-sm transition-all"
            >
              Open Admin
            </Link>
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 text-white">
        <div className="max-w-6xl mx-auto px-6 py-16 space-y-4">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white border border-white/25 backdrop-blur">
            Multi-Tenant Hotel Booking Engine SaaS
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight max-w-2xl">
            Direct bookings, inventory &amp; payments for every hotel.
          </h1>
          <p className="text-lg text-indigo-100 leading-relaxed max-w-2xl">
            Centralized multi-tenant booking engine with date-wise inventory locking, per-property
            Razorpay merchant accounts, and an embeddable JavaScript widget.
          </p>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-6 -mt-8 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {MODULES.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between"
            >
              <div className={`h-2 w-full bg-gradient-to-r ${m.accent}`} />
              <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-lg text-slate-900">{m.title}</h2>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${m.badgeClass}`}>
                      {m.badge}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{m.desc}</p>
                </div>
                <div className={`text-sm font-semibold pt-2 ${m.linkClass} group-hover:translate-x-1 transition-transform`}>
                  Open module →
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

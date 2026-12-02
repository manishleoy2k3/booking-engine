import Link from "next/link";

const NAV_ITEMS = [
  "Overview",
  "Reservations",
  "Availability Calendar",
  "Room Categories",
  "Rates",
  "Payments",
  "Widget Settings",
];

const KPIS = [
  { label: "Today's Arrivals", value: "0", gradient: "from-blue-500 to-indigo-600" },
  { label: "Confirmed Bookings", value: "0", gradient: "from-emerald-500 to-teal-600" },
  { label: "Pending Payment", value: "0", gradient: "from-amber-500 to-orange-600" },
  { label: "Booking Revenue", value: "₹0", gradient: "from-violet-500 to-purple-600" },
];

export default async function HotelDashboardPage({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  const { propertySlug } = await params;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex">
      <aside className="w-64 bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 text-white hidden md:flex flex-col p-5 space-y-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
            Hotel Admin
          </span>
          <h1 className="font-bold text-lg mt-1 capitalize text-white">
            {propertySlug.replaceAll("-", " ")}
          </h1>
        </div>
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item, idx) => (
            <div
              key={item}
              className={`px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                idx === 0
                  ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              {item}
            </div>
          ))}
        </nav>
      </aside>

      <main className="flex-1 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Property Overview</h2>
            <p className="text-sm text-slate-500">Real-time bookings, inventory, and widget integration</p>
          </div>
          <Link
            href={`/book/${propertySlug}`}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:from-indigo-500 hover:to-violet-500 transition-all"
          >
            Open Hosted Booking Page →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {KPIS.map((kpi) => (
            <div
              key={kpi.label}
              className={`rounded-2xl p-5 text-white bg-gradient-to-br ${kpi.gradient} shadow-md`}
            >
              <p className="text-sm text-white/85 font-medium">{kpi.label}</p>
              <p className="text-3xl font-bold mt-2">{kpi.value}</p>
            </div>
          ))}
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-900">Embeddable Booking Widget</h3>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              HTML / WordPress / React / Next.js
            </span>
          </div>
          <p className="text-sm text-slate-600">
            Paste this snippet into your hotel website to embed the booking engine:
          </p>
          <pre className="bg-slate-950 text-emerald-300 p-4 rounded-xl text-xs overflow-x-auto border border-slate-800">
{`<div id="hotelflow-widget" data-property="${propertySlug}"></div>
<script src="${process.env.WIDGET_BASE_URL || "http://localhost:3000"}/widget.js" async></script>`}
          </pre>
        </section>
      </main>
    </div>
  );
}

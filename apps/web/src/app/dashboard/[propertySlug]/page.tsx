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

export default async function HotelDashboardPage({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  const { propertySlug } = await params;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <aside className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col p-5 space-y-6">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Hotel Admin
          </span>
          <h1 className="font-semibold text-base mt-1 capitalize">
            {propertySlug.replaceAll("-", " ")}
          </h1>
        </div>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item, idx) => (
            <div
              key={item}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${
                idx === 0
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item}
            </div>
          ))}
        </nav>
      </aside>

      <main className="flex-1 p-6 md:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold tracking-tight">Overview</h2>
          <Link
            href={`/book/${propertySlug}`}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium"
          >
            Open Hosted Booking Page
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Today's Arrivals", value: "0" },
            { label: "Confirmed Bookings", value: "0" },
            { label: "Pending Payment", value: "0" },
            { label: "Booking Revenue", value: "₹0" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white border border-slate-200 rounded-xl p-5"
            >
              <p className="text-sm text-slate-500">{kpi.label}</p>
              <p className="text-2xl font-semibold mt-1">{kpi.value}</p>
            </div>
          ))}
        </div>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="font-semibold text-base">Embeddable Booking Widget</h3>
          <p className="text-sm text-slate-600">
            Paste this snippet into any HTML, WordPress, React, or Next.js website:
          </p>
          <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg text-xs overflow-x-auto">
{`<div id="hotelflow-widget" data-property="${propertySlug}"></div>
<script src="${process.env.WIDGET_BASE_URL || "http://localhost:3000"}/widget.js" async></script>`}
          </pre>
        </section>
      </main>
    </div>
  );
}

import Link from "next/link";

export default function HomePage() {
  const productName = process.env.NEXT_PUBLIC_PRODUCT_NAME || "HotelFlow";

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50 text-slate-900">
      <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-2xl shadow-sm p-8 space-y-6">
        <div className="space-y-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
            Multi-Tenant SaaS Foundation
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">{productName}</h1>
          <p className="text-slate-600">
            Independent hotel booking engine, date-wise inventory management, and per-property
            payment gateway platform.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <Link
            href="/admin"
            className="block p-4 rounded-xl border border-slate-200 hover:border-slate-400 transition-colors"
          >
            <h2 className="font-medium text-slate-900">Platform Super Admin</h2>
            <p className="text-sm text-slate-500 mt-1">
              Manage tenants, properties, subscription plans, and audit logs.
            </p>
          </Link>
          <Link
            href="/api/v1/health"
            className="block p-4 rounded-xl border border-slate-200 hover:border-slate-400 transition-colors"
          >
            <h2 className="font-medium text-slate-900">API v1 Health</h2>
            <p className="text-sm text-slate-500 mt-1">
              Verify backend service status and database connectivity.
            </p>
          </Link>
        </div>
      </div>
    </main>
  );
}

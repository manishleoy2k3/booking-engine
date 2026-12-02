import Link from "next/link";

export default function PlatformAdminPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-lg tracking-tight">Platform Super Admin</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              Phase 1 Foundation
            </span>
          </div>
          <Link href="/" className="text-sm text-slate-600 hover:text-slate-900">
            Back to Home
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-sm text-slate-500">Tenants</p>
            <p className="text-2xl font-semibold mt-1">Multi-Tenant Registry</p>
            <p className="text-xs text-slate-400 mt-2">
              Protected by Super Admin RBAC &amp; PostgreSQL RLS
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-sm text-slate-500">Subscription Plans</p>
            <p className="text-2xl font-semibold mt-1">Starter / Growth / Pro</p>
            <p className="text-xs text-slate-400 mt-2">
              Configurable INR pricing &amp; room limits
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-sm text-slate-500">Audit Trail</p>
            <p className="text-2xl font-semibold mt-1">Immutable Logs</p>
            <p className="text-xs text-slate-400 mt-2">
              Every privileged action is recorded
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";

interface TenantRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  createdAt: string;
  properties: Array<{ id: string; name: string; slug: string; status: string }>;
}

interface PlanRow {
  id: string;
  code: string;
  name: string;
  monthlyPriceMinor: number;
  maxRooms: number;
  maxProperties: number;
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
}

export function AdminClient({
  initialTenants,
  plans,
  auditLogs,
  dbConnected,
}: {
  initialTenants: TenantRow[];
  plans: PlanRow[];
  auditLogs: AuditRow[];
  dbConnected: boolean;
}) {
  const [tenants, setTenants] = useState<TenantRow[]>(initialTenants);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/v1/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error || "Failed to create tenant" });
      } else {
        setTenants((prev) => [
          { ...json.data, createdAt: new Date().toISOString(), properties: [] },
          ...prev,
        ]);
        setName("");
        setSlug("");
        setMessage({ type: "ok", text: `Tenant "${json.data.name}" created.` });
      }
    } catch {
      setMessage({ type: "err", text: "Network error creating tenant" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-lg tracking-tight">Platform Super Admin</span>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                dbConnected ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              {dbConnected ? "Database Connected" : "Database Not Connected"}
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/onboarding" className="text-slate-600 hover:text-slate-900">
              Onboarding Wizard
            </Link>
            <Link href="/" className="text-slate-600 hover:text-slate-900">
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Create Tenant */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-semibold text-base">Onboard New Tenant</h2>
          <form onSubmit={handleCreateTenant} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <label className="block text-sm">
              <span className="text-slate-700 font-medium">Tenant Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sunrise Hospitality"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-700 font-medium">Slug</span>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="sunrise-hospitality"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create Tenant"}
            </button>
          </form>
          {message && (
            <p
              className={`text-sm ${
                message.type === "ok" ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {message.text}
            </p>
          )}
        </section>

        {/* Tenants & Properties */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-base">Tenants &amp; Properties ({tenants.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 font-medium">Tenant</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Properties</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tenants.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-6 text-center text-slate-500">
                      No tenants found. Run <code className="bg-slate-100 px-1.5 py-0.5 rounded">npm run db:seed</code> or create one above.
                    </td>
                  </tr>
                ) : (
                  tenants.map((t) => (
                    <tr key={t.id}>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{t.name}</div>
                        <div className="text-xs text-slate-500 font-mono">{t.slug}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {t.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 space-y-1">
                        {t.properties.length === 0 ? (
                          <span className="text-xs text-slate-400">No properties yet</span>
                        ) : (
                          t.properties.map((p) => (
                            <div key={p.id} className="flex items-center gap-3">
                              <span className="font-medium">{p.name}</span>
                              <Link
                                href={`/dashboard/${p.slug}`}
                                className="text-xs text-blue-600 hover:underline"
                              >
                                Dashboard
                              </Link>
                              <Link
                                href={`/book/${p.slug}`}
                                className="text-xs text-emerald-600 hover:underline"
                              >
                                Booking Page
                              </Link>
                            </div>
                          ))
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Subscription Plans & Audit Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-semibold text-base">Subscription Plans</h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 font-medium">Plan</th>
                  <th className="px-6 py-3 font-medium">Price / mo</th>
                  <th className="px-6 py-3 font-medium">Max Rooms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plans.map((p) => (
                  <tr key={p.id}>
                    <td className="px-6 py-3 font-medium">{p.name}</td>
                    <td className="px-6 py-3">
                      {p.monthlyPriceMinor === 0
                        ? "Custom"
                        : `₹${(p.monthlyPriceMinor / 100).toLocaleString("en-IN")}`}
                    </td>
                    <td className="px-6 py-3">{p.maxRooms}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-semibold text-base">Recent Audit Logs</h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 font-medium">Action</th>
                  <th className="px-6 py-3 font-medium">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-6 py-6 text-center text-slate-500">
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td className="px-6 py-3 font-mono text-xs">{a.action}</td>
                      <td className="px-6 py-3 text-slate-600">{a.entityType}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </div>
      </main>
    </div>
  );
}

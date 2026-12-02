"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  CreditCard,
  FileText,
  LayoutDashboard,
  Plus,
  Search,
  ShieldCheck,
  TrendingUp,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge, statusToBadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency, formatDate } from "@/lib/utils";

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

type AdminSection = "overview" | "tenants" | "subscriptions" | "audit";

// Clearly labelled sample trend data for visualization when time-series endpoint is not yet implemented
const SAMPLE_BOOKING_TREND = [
  { month: "Jul", bookings: 120, tenants: 4 },
  { month: "Aug", bookings: 185, tenants: 6 },
  { month: "Sep", bookings: 240, tenants: 9 },
  { month: "Oct", bookings: 310, tenants: 12 },
  { month: "Nov", bookings: 390, tenants: 15 },
  { month: "Dec", bookings: 465, tenants: 18 },
];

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
  const [section, setSection] = useState<AdminSection>("overview");
  const [tenants, setTenants] = useState<TenantRow[]>(initialTenants);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      const matchesSearch =
        !search.trim() ||
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.slug.toLowerCase().includes(search.toLowerCase()) ||
        t.properties.some((p) => p.name.toLowerCase().includes(search.toLowerCase()));
      const matchesStatus = statusFilter === "ALL" || t.status.toUpperCase() === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [tenants, search, statusFilter]);

  const activeTenantsCount = useMemo(
    () => tenants.filter((t) => t.status.toUpperCase() === "ACTIVE").length,
    [tenants]
  );
  const totalPropertiesCount = useMemo(
    () => tenants.reduce((acc, t) => acc + t.properties.length, 0),
    [tenants]
  );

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
        setShowCreateForm(false);
        setMessage({ type: "ok", text: `Tenant "${json.data.name}" created successfully.` });
      }
    } catch {
      setMessage({ type: "err", text: "Network error creating tenant" });
    } finally {
      setSubmitting(false);
    }
  }

  const navItems: NavItem[] = [
    {
      id: "overview",
      label: "Platform Overview",
      icon: LayoutDashboard,
      active: section === "overview",
      onClick: () => setSection("overview"),
    },
    {
      id: "tenants",
      label: "Tenants & Hotels",
      icon: Building2,
      badge: tenants.length,
      active: section === "tenants",
      onClick: () => setSection("tenants"),
    },
    {
      id: "subscriptions",
      label: "Subscriptions",
      icon: CreditCard,
      badge: plans.length,
      active: section === "subscriptions",
      onClick: () => setSection("subscriptions"),
    },
    {
      id: "audit",
      label: "Audit Logs",
      icon: FileText,
      badge: auditLogs.length,
      active: section === "audit",
      onClick: () => setSection("audit"),
    },
  ];

  return (
    <AppShell
      navItems={navItems}
      contextLabel="Platform Super Admin"
      contextSublabel={dbConnected ? "PostgreSQL Connected" : "Database Offline"}
      breadcrumbs={[{ label: "Platform Admin" }, { label: navItems.find((n) => n.id === section)?.label || "Overview" }]}
      pageTitle="Platform Administration"
      userRole="Super Admin"
      userEmail="platform@hotelflow.io"
      headerActions={
        <Badge variant={dbConnected ? "success" : "warning"}>
          {dbConnected ? "DB Connected" : "DB Offline"}
        </Badge>
      }
    >
      <div className="space-y-6">
        {message && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
              message.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {message.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {section === "overview" && (
          <>
            <PageHeader
              title="Platform Overview"
              description="Multi-tenant health, onboarded properties, subscriptions, and platform activity."
              actions={
                <Button onClick={() => { setSection("tenants"); setShowCreateForm(true); }}>
                  <Plus className="h-4 w-4" />
                  New Tenant
                </Button>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                label="Total Onboarded Tenants"
                value={tenants.length}
                subtitle={`${totalPropertiesCount} properties configured`}
                icon={Building2}
              />
              <KpiCard
                label="Active Hotels"
                value={activeTenantsCount}
                subtitle={`${tenants.length ? Math.round((activeTenantsCount / tenants.length) * 100) : 0}% active rate`}
                icon={ShieldCheck}
              />
              <KpiCard
                label="Subscription Plans"
                value={plans.length}
                subtitle="Configured SaaS tiers"
                icon={CreditCard}
              />
              <KpiCard
                label="Recent Audit Events"
                value={auditLogs.length}
                subtitle="Immutable platform log"
                icon={Activity}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Booking & Tenant Growth</CardTitle>
                    <CardDescription>
                      Sample trend visualization (platform time-series API pending)
                    </CardDescription>
                  </div>
                  <Badge variant="indigo">Sample Data</Badge>
                </CardHeader>
                <CardContent>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={SAMPLE_BOOKING_TREND} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: "0.75rem",
                            borderColor: "#e2e8f0",
                            fontSize: "12px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="bookings"
                          stroke="#4f46e5"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#indigoGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Platform Activity</CardTitle>
                  <CardDescription>Latest immutable audit log entries</CardDescription>
                </CardHeader>
                <CardContent>
                  {auditLogs.length === 0 ? (
                    <EmptyState
                      icon={Activity}
                      title="No activity yet"
                      description="Platform actions will appear here once tenants or properties are created."
                    />
                  ) : (
                    <div className="space-y-3">
                      {auditLogs.slice(0, 6).map((log) => (
                        <div
                          key={log.id}
                          className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-900">{log.action}</p>
                            <p className="truncate text-[11px] text-slate-500">
                              {log.entityType} {log.entityId ? `• ${log.entityId.slice(0, 8)}` : ""}
                            </p>
                          </div>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {formatDate(log.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {section === "tenants" && (
          <>
            <PageHeader
              title="Tenants & Hotels"
              description="Searchable directory of onboarded hotel tenants and their properties."
              actions={
                <Button onClick={() => setShowCreateForm((v) => !v)}>
                  <Plus className="h-4 w-4" />
                  {showCreateForm ? "Cancel" : "Create Tenant"}
                </Button>
              }
            />

            {showCreateForm && (
              <Card>
                <CardHeader>
                  <CardTitle>Create New Tenant</CardTitle>
                  <CardDescription>Provision a new hotel organization in the platform.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateTenant} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                    <Input
                      label="Tenant / Hotel Group Name"
                      placeholder="Baidyanatham Hospitality"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (!slug) {
                          setSlug(
                            e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, "-")
                              .replace(/^-|-$/g, "")
                          );
                        }
                      }}
                      required
                    />
                    <Input
                      label="URL Slug"
                      placeholder="baidyanatham-hospitality"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      required
                    />
                    <Button type="submit" loading={submitting}>
                      Create Tenant
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="search"
                      placeholder="Search tenants or properties..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    {["ALL", "ACTIVE", "PENDING", "SUSPENDED"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          statusFilter === st
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {filteredTenants.length === 0 ? (
                  <EmptyState
                    icon={Building2}
                    title="No matching tenants"
                    description="Try adjusting your search or create a new hotel tenant."
                    action={
                      <Button variant="outline" onClick={() => { setSearch(""); setStatusFilter("ALL"); }}>
                        Reset Filters
                      </Button>
                    }
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                          <th className="py-3 pr-4">Tenant</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Properties</th>
                          <th className="py-3 px-4">Created</th>
                          <th className="py-3 pl-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredTenants.map((tenant) => (
                          <tr key={tenant.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 pr-4">
                              <p className="font-medium text-slate-900">{tenant.name}</p>
                              <p className="text-xs text-slate-500">{tenant.slug}</p>
                            </td>
                            <td className="py-3.5 px-4">
                              <Badge variant={statusToBadgeVariant(tenant.status)}>
                                {tenant.status}
                              </Badge>
                            </td>
                            <td className="py-3.5 px-4">
                              {tenant.properties.length === 0 ? (
                                <span className="text-xs text-slate-400">No properties</span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {tenant.properties.map((prop) => (
                                    <Link
                                      key={prop.id}
                                      href={`/dashboard/${prop.slug}`}
                                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
                                    >
                                      {prop.name}
                                      <ExternalLink className="h-3 w-3" />
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-500">
                              {formatDate(tenant.createdAt)}
                            </td>
                            <td className="py-3.5 pl-4 text-right">
                              {tenant.properties[0] ? (
                                <Link
                                  href={`/dashboard/${tenant.properties[0].slug}`}
                                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                                >
                                  Open Dashboard →
                                </Link>
                              ) : (
                                <Link
                                  href="/onboarding"
                                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                                >
                                  Onboard →
                                </Link>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {section === "subscriptions" && (
          <>
            <PageHeader
              title="Subscription Management"
              description="Configured SaaS plans and limits. Automated billing collection is not yet connected."
            />
            {plans.length === 0 ? (
              <EmptyState
                icon={CreditCard}
                title="No subscription plans found"
                description="Seed the database to populate default SaaS subscription tiers."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {plans.map((plan) => (
                  <Card key={plan.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>{plan.name}</CardTitle>
                        <Badge variant="indigo">{plan.code}</Badge>
                      </div>
                      <CardDescription>
                        {formatCurrency(plan.monthlyPriceMinor)} / month
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-xs text-slate-600">
                      <div className="flex justify-between border-b border-slate-100 pb-2">
                        <span>Max Properties</span>
                        <span className="font-semibold text-slate-900">{plan.maxProperties}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Max Rooms</span>
                        <span className="font-semibold text-slate-900">{plan.maxRooms}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        {section === "audit" && (
          <>
            <PageHeader
              title="Platform Audit Logs"
              description="Immutable record of administrative and tenant actions."
            />
            <Card>
              <CardContent className="pt-5">
                {auditLogs.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title="No audit logs recorded"
                    description="Actions performed across the platform will be logged here."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                          <th className="py-3 pr-4">Action</th>
                          <th className="py-3 px-4">Resource</th>
                          <th className="py-3 px-4">Entity ID</th>
                          <th className="py-3 pl-4 text-right">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50/70">
                            <td className="py-3 pr-4 font-medium text-slate-900">{log.action}</td>
                            <td className="py-3 px-4">
                              <Badge variant="neutral">{log.entityType}</Badge>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500">
                              {log.entityId || "—"}
                            </td>
                            <td className="py-3 pl-4 text-right text-xs text-slate-500">
                              {formatDate(log.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}

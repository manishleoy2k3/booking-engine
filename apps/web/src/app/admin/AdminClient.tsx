"use client";

import { useEffect, useMemo, useState } from "react";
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
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Bell,
  Menu,
  X,
  ArrowUpRight,
  Copy,
  Check,
  Code2,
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
import { formatCurrency, formatDate } from "@/lib/utils";

interface TenantRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  createdAt: string;
  properties: Array<{ id: string; name: string; slug: string; status: string; email?: string | null }>;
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

type AdminSection =
  | "overview"
  | "analytics"
  | "tenants"
  | "subscriptions"
  | "audit"
  | "settings";

// Clearly labelled sample trend data for visualization when time-series endpoint is not yet implemented
const SAMPLE_REVENUE_TREND = [
  { month: "Jan", bookings: 42, revenue: 28 },
  { month: "Feb", bookings: 54, revenue: 36 },
  { month: "Mar", bookings: 61, revenue: 44 },
  { month: "Apr", bookings: 58, revenue: 42 },
  { month: "May", bookings: 74, revenue: 56 },
  { month: "Jun", bookings: 82, revenue: 64 },
  { month: "Jul", bookings: 91, revenue: 72 },
  { month: "Aug", bookings: 96, revenue: 79 },
  { month: "Sep", bookings: 112, revenue: 94 },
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [customTenants, setCustomTenants] = useState<TenantRow[]>(initialTenants);
  const tenants = customTenants;
  const activePlans = plans;
  const activeAuditLogs = auditLogs;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [editingTenant, setEditingTenant] = useState<TenantRow | null>(null);
  const [integrationProperty, setIntegrationProperty] = useState<{ name: string; slug: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleCopyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Fallback ignored if clipboard permission is unavailable
    }
  }
  const [editName, setEditName] = useState("");
  const [editStatus, setEditStatus] = useState<"ACTIVE" | "SUSPENDED">("ACTIVE");
  const [editManagerEmail, setEditManagerEmail] = useState("");
  const [editWebsiteUrl, setEditWebsiteUrl] = useState("");
  const [editUpiId, setEditUpiId] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("hf_auth") : null;
    const handleLogoutEvent = () => {
      window.location.href = "/login?role=platform_admin&next=/admin";
    };
    if (channel) {
      channel.onmessage = (e) => {
        if (e.data?.type === "LOGOUT") handleLogoutEvent();
      };
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === "hf_logout_event") handleLogoutEvent();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      channel?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  async function handleAdminLogout() {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel("hf_auth");
      ch.postMessage({ type: "LOGOUT" });
      ch.close();
    }
    try {
      localStorage.setItem("hf_logout_event", String(Date.now()));
    } catch {}
    await fetch("/api/v1/auth/logout", { method: "POST" });
    window.location.href = "/login?role=platform_admin&next=/admin";
  }

  async function handleUpdatePropertyEmail(
    propertyId: string,
    propertyName: string,
    currentEmail?: string | null
  ) {
    const nextEmail = window.prompt(
      `Enter Reception / Property Email for "${propertyName}":`,
      currentEmail ?? ""
    );
    if (nextEmail === null) return;
    const trimmed = nextEmail.trim();
    if (!trimmed) return;
    try {
      const res = await fetch(`/api/v1/properties/${propertyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error || "Failed to update property email." });
        return;
      }
      setCustomTenants((prev) =>
        prev.map((t) => ({
          ...t,
          properties: t.properties.map((p) =>
            p.id === propertyId ? { ...p, email: trimmed } : p
          ),
        }))
      );
      setMessage({ type: "ok", text: `Updated email for "${propertyName}" to ${trimmed}.` });
    } catch {
      setMessage({ type: "err", text: "Network error while updating property email." });
    }
  }

  async function handleResetManagerPassword(propertySlug: string) {
    const newPassword = window.prompt(
      `Enter new Hotel Manager password for "${propertySlug}" (min 8 characters):`
    );
    if (!newPassword) return;
    if (newPassword.length < 8) {
      setMessage({ type: "err", text: "Password must be at least 8 characters." });
      return;
    }
    try {
      const res = await fetch("/api/v1/auth/admin-reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertySlug, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error || "Failed to reset password." });
        return;
      }
      setMessage({ type: "ok", text: json.data.message });
    } catch {
      setMessage({ type: "err", text: "Network error while resetting password." });
    }
  }

  function handleEditTenant(tenant: TenantRow) {
    setEditingTenant(tenant);
    setEditName(tenant.name);
    setEditStatus(tenant.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE");
    setEditManagerEmail("");
    setEditWebsiteUrl("");
    setEditUpiId("");
    setEditLogoUrl("");
  }

  async function handleSaveEditTenant(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTenant) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/v1/tenants/${editingTenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          status: editStatus,
          ...(editWebsiteUrl.trim() ? { websiteUrl: editWebsiteUrl.trim() } : {}),
          ...(editUpiId.trim() ? { upiId: editUpiId.trim() } : {}),
          ...(editLogoUrl.trim() ? { logoUrl: editLogoUrl.trim() } : {}),
          ...(editManagerEmail.trim() ? { managerEmail: editManagerEmail.trim() } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error || "Failed to update hotel." });
        return;
      }
      setCustomTenants((prev) =>
        prev.map((t) =>
          t.id === editingTenant.id
            ? { ...t, name: json.data.name, status: json.data.status, properties: json.data.properties ?? t.properties }
            : t
        )
      );
      setMessage({ type: "ok", text: `Updated "${json.data.name}".` });
      setEditingTenant(null);
    } catch {
      setMessage({ type: "err", text: "Network error while updating hotel." });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteTenant(tenant: TenantRow) {
    if (!window.confirm(`Delete "${tenant.name}" and all its properties? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/v1/tenants/${tenant.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error || "Failed to delete hotel." });
        return;
      }
      setCustomTenants((prev) => prev.filter((t) => t.id !== tenant.id));
      setMessage({ type: "ok", text: `Deleted "${tenant.name}".` });
    } catch {
      setMessage({ type: "err", text: "Network error while deleting hotel." });
    }
  }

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
  const activeRate = tenants.length ? Math.round((activeTenantsCount / tenants.length) * 100) : 0;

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
        setCustomTenants((prev) => [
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

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "tenants", label: "Hotels Onboarded", icon: Building2, badge: tenants.length },
    { id: "analytics", label: "Analytics & Revenue", icon: Activity },
    { id: "subscriptions", label: "Plans & Billing", icon: CreditCard, badge: activePlans.length },
    { id: "audit", label: "Audit Logs", icon: FileText, badge: activeAuditLogs.length },
    { id: "settings", label: "Platform Settings", icon: ShieldCheck },
  ];

  const statusPill = (status: string) => {
    const s = status.toUpperCase();
    if (["ACTIVE", "CONFIRMED", "PAID"].includes(s)) {
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    }
    if (["PENDING", "ONBOARDING", "TRIAL"].includes(s)) {
      return "bg-amber-500/15 text-amber-400 border-amber-500/30";
    }
    return "bg-rose-500/15 text-rose-400 border-rose-500/30";
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-[#0D111D] border-r border-white/10 text-slate-300">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold text-xs shadow-lg shadow-indigo-500/20">
            HF
          </div>
          <span className="text-base font-semibold tracking-tight text-white">HotelFlow</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="md:hidden rounded-lg p-1 text-slate-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-5 pb-2">
        <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Platform Control
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-white/10 text-white shadow-sm border border-white/10"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-indigo-400" : ""}`} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge !== undefined && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <Link
          href="/onboarding"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Onboard New Hotel
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080B12] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#080B12]/90 px-4 sm:px-6 backdrop-blur">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="search"
                placeholder="Search tenants, hotels, or slugs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/10 bg-[#111623] pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600/30 border border-indigo-500/40 text-xs font-semibold text-indigo-300">
              SA
            </div>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1500px] w-full mx-auto space-y-6">
          {/* Page Title & Breadcrumb */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                {navItems.find((n) => n.id === section)?.label || "Platform Overview"}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Home &gt; Platform Admin &gt; {navItems.find((n) => n.id === section)?.label}
              </p>
            </div>
          </div>

          {message && (
            <div
              role="status"
              className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
                message.type === "ok"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-300"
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Summary Column */}
              <div className="lg:col-span-4 space-y-6">
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-5 space-y-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-slate-400">Onboarded Tenants</p>
                      <p className="mt-1 text-3xl font-bold text-white tabular-nums">{tenants.length}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {totalPropertiesCount} properties active
                      </p>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-indigo-300">
                      HF
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5">
                      <span className="text-slate-400">ACTIVE</span>
                      <span className="font-semibold text-indigo-400 tabular-nums">{activeTenantsCount}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5">
                      <span className="text-slate-400">PLANS</span>
                      <span className="font-semibold text-indigo-400 tabular-nums">{activePlans.length}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5">
                      <span className="text-slate-400">AUDIT</span>
                      <span className="font-semibold text-indigo-400 tabular-nums">{activeAuditLogs.length}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSection("tenants");
                        setShowCreateForm(true);
                      }}
                      className="rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
                    >
                      + Create Tenant
                    </button>
                    <Link
                      href="/onboarding"
                      className="flex items-center justify-center rounded-xl border border-white/10 bg-[#0B0F19] py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/5 transition-colors"
                    >
                      Wizard
                    </Link>
                  </div>
                </div>

                {/* Activation Progress Card */}
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-white">Tenant Activation Rate</p>
                    <span className="text-xs font-semibold text-emerald-400">{activeRate}%</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {activeTenantsCount} of {tenants.length} tenants currently active
                  </p>
                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                      style={{ width: `${activeRate}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Right Main Column */}
              <div className="lg:col-span-8 space-y-6">
                {/* 4 Top KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-white/10 bg-[#111623] p-4">
                    <p className="text-xs font-medium text-emerald-400">Active Hotels</p>
                    <p className="mt-2 text-2xl font-bold text-white tabular-nums">{activeTenantsCount}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Live tenants</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#111623] p-4">
                    <p className="text-xs font-medium text-indigo-400">Properties</p>
                    <p className="mt-2 text-2xl font-bold text-white tabular-nums">{totalPropertiesCount}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Configured</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#111623] p-4">
                    <p className="text-xs font-medium text-violet-400">SaaS Plans</p>
                    <p className="mt-2 text-2xl font-bold text-white tabular-nums">{activePlans.length}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Active tiers</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#111623] p-4">
                    <p className="text-xs font-medium text-amber-400">Audit Events</p>
                    <p className="mt-2 text-2xl font-bold text-white tabular-nums">{activeAuditLogs.length}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Immutable log</p>
                  </div>
                </div>

                {/* Revenue & Growth Chart */}
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-white">Platform Growth Trends</h2>
                      <p className="text-xs text-slate-400">
                        Sample monthly booking &amp; revenue trajectory (time-series API pending)
                      </p>
                    </div>
                    <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300">
                      Sample Data
                    </span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={SAMPLE_REVENUE_TREND} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="darkIndigo" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="darkViolet" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#a855f7" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0D111D",
                            borderColor: "rgba(255,255,255,0.1)",
                            borderRadius: "0.75rem",
                            fontSize: "12px",
                            color: "#f8fafc",
                          }}
                        />
                        <Area type="monotone" dataKey="bookings" stroke="#6366f1" strokeWidth={2} fill="url(#darkIndigo)" />
                        <Area type="monotone" dataKey="revenue" stroke="#a855f7" strokeWidth={2} fill="url(#darkViolet)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Recent Tenants Table */}
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-white">Recent Tenants</h2>
                      <p className="text-xs text-slate-400">{tenants.length} onboarded organizations</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection("tenants")}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      View All
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-slate-400">
                          <th className="py-2.5 pr-4 font-medium">Tenant</th>
                          <th className="py-2.5 px-4 font-medium">Properties</th>
                          <th className="py-2.5 px-4 font-medium">Created</th>
                          <th className="py-2.5 px-4 font-medium">Status</th>
                          <th className="py-2.5 pl-4 text-right font-medium">Dashboard</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredTenants.slice(0, 5).map((t) => (
                          <tr key={t.id} className="hover:bg-white/[0.02]">
                            <td className="py-3 pr-4 font-medium text-white">{t.name}</td>
                            <td className="py-3 px-4 text-slate-400">{t.properties.length}</td>
                            <td className="py-3 px-4 text-slate-400">{formatDate(t.createdAt)}</td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusPill(t.status)}`}>
                                {t.status}
                              </span>
                            </td>
                            <td className="py-3 pl-4 text-right">
                              {t.properties[0] ? (
                                <Link
                                  href={`/dashboard/${t.properties[0].slug}`}
                                  className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                                >
                                  Open <ArrowUpRight className="h-3.5 w-3.5" />
                                </Link>
                              ) : (
                                <span className="text-slate-500">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {section === "tenants" && (
            <div className="space-y-6">
              {showCreateForm && (
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-white">Create New Tenant</h2>
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                  <form onSubmit={handleCreateTenant} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">Tenant Name</label>
                      <input
                        type="text"
                        required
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
                        className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0F19] px-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">Property Id</label>
                      <input
                        type="text"
                        required
                        placeholder="baidyanatham-hospitality"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        className="h-9 w-full rounded-lg border border-white/10 bg-[#0B0F19] px-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-9 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                    >
                      {submitting ? "Creating..." : "Create Tenant"}
                    </button>
                  </form>
                </div>
              )}

              <div className="rounded-2xl border border-white/10 bg-[#111623] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-semibold text-white">All Onboarded Hotels</h2>
                  <div className="flex gap-1.5">
                    {["ALL", "ACTIVE", "PENDING", "SUSPENDED"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                          statusFilter === st
                            ? "bg-indigo-600 text-white"
                            : "bg-white/5 text-slate-400 hover:text-white"
                        }`}
                      >
                        {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-xs text-slate-400">
                        <th className="py-3 pr-4">Tenant</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Properties</th>
                        <th className="py-3 px-4">Created</th>
                        <th className="py-3 pl-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredTenants.map((tenant) => (
                        <tr key={tenant.id} className="hover:bg-white/[0.02]">
                          <td className="py-3.5 pr-4">
                            <p className="font-medium text-white">{tenant.name}</p>
                            <p className="text-xs text-slate-400">{tenant.slug}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusPill(tenant.status)}`}>
                              {tenant.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              {tenant.properties.map((p) => (
                                <div key={p.id} className="inline-flex items-center gap-1">
                                  <Link
                                    href={`/dashboard/${p.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-slate-200 hover:border-indigo-400"
                                  >
                                    {p.name}
                                    <ExternalLink className="h-3 w-3" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => handleResetManagerPassword(p.slug)}
                                    className="inline-flex items-center rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
                                  >
                                    Reset Password
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdatePropertyEmail(p.id, p.name, p.email)}
                                    className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                                  >
                                    {p.email ? "Edit Email" : "Set Email"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setIntegrationProperty({ name: p.name, slug: p.slug })}
                                    className="inline-flex items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20"
                                  >
                                    <Code2 className="h-3 w-3" />
                                    Integration
                                  </button>
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-400">{formatDate(tenant.createdAt)}</td>
                          <td className="py-3.5 pl-4 text-right text-xs">
                            <div className="inline-flex items-center gap-2">
                              {tenant.properties[0] ? (
                                <Link
                                  href={`/dashboard/${tenant.properties[0].slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-indigo-400 hover:text-indigo-300"
                                >
                                  Open →
                                </Link>
                              ) : (
                                <Link href="/onboarding" className="text-slate-400 hover:text-white">
                                  Onboard →
                                </Link>
                              )}
                              <button
                                type="button"
                                onClick={() => handleEditTenant(tenant)}
                                className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-white/10"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTenant(tenant)}
                                className="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300 hover:bg-rose-500/20"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {section === "subscriptions" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activePlans.map((plan) => (
                <div key={plan.id} className="rounded-2xl border border-white/10 bg-[#111623] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-white">{plan.name}</h3>
                    <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
                      {plan.code}
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-white tabular-nums">
                    {formatCurrency(plan.monthlyPriceMinor)}
                    <span className="text-xs font-normal text-slate-400"> / month</span>
                  </p>
                  <div className="space-y-2 border-t border-white/10 pt-3 text-xs text-slate-400">
                    <div className="flex justify-between">
                      <span>Max Properties</span>
                      <span className="font-semibold text-white">{plan.maxProperties}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Max Rooms</span>
                      <span className="font-semibold text-white">{plan.maxRooms}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === "analytics" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-4">
                  <p className="text-xs font-medium text-emerald-400">Sample MRR</p>
                  <p className="mt-2 text-2xl font-bold text-white tabular-nums">₹1,42,500</p>
                  <p className="mt-1 text-[11px] text-slate-400">+12.5% vs last month</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-4">
                  <p className="text-xs font-medium text-indigo-400">Booking Volume</p>
                  <p className="mt-2 text-2xl font-bold text-white tabular-nums">465</p>
                  <p className="mt-1 text-[11px] text-slate-400">Last 30 days (sample)</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-4">
                  <p className="text-xs font-medium text-violet-400">Active Hotels</p>
                  <p className="mt-2 text-2xl font-bold text-white tabular-nums">{activeTenantsCount}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{totalPropertiesCount} properties</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#111623] p-4">
                  <p className="text-xs font-medium text-amber-400">Avg. Occupancy</p>
                  <p className="mt-2 text-2xl font-bold text-white tabular-nums">78%</p>
                  <p className="mt-1 text-[11px] text-slate-400">Across active properties</p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111623] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white">Revenue &amp; Booking Trajectory</h2>
                    <p className="text-xs text-slate-400">
                      Sample monthly platform analytics (time-series API pending)
                    </p>
                  </div>
                  <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300">
                    Sample Data
                  </span>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={SAMPLE_REVENUE_TREND} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="analyticsIndigo" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="analyticsViolet" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#a855f7" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0D111D",
                          borderColor: "rgba(255,255,255,0.1)",
                          borderRadius: "0.75rem",
                          fontSize: "12px",
                          color: "#f8fafc",
                        }}
                      />
                      <Area type="monotone" dataKey="bookings" stroke="#6366f1" strokeWidth={2} fill="url(#analyticsIndigo)" />
                      <Area type="monotone" dataKey="revenue" stroke="#a855f7" strokeWidth={2} fill="url(#analyticsViolet)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {section === "settings" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-white/10 bg-[#111623] p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-white">General Platform Configuration</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Default settings applied to newly onboarded tenants.</p>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3">
                    <span className="text-slate-400">Product Name</span>
                    <span className="font-medium text-white">HotelFlow</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3">
                    <span className="text-slate-400">Default Currency</span>
                    <span className="font-medium text-white">INR (₹)</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3">
                    <span className="text-slate-400">Default Timezone</span>
                    <span className="font-medium text-white">Asia/Kolkata</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111623] p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-white">Security &amp; Infrastructure</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Platform-wide database, webhook, and origin policies.</p>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3">
                    <span className="text-slate-400">PostgreSQL Connection</span>
                    <span className={`font-medium ${dbConnected ? "text-emerald-400" : "text-amber-400"}`}>
                      {dbConnected ? "Connected" : "Offline (Demo Mode)"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3">
                    <span className="text-slate-400">Razorpay Webhook Verification</span>
                    <span className="font-medium text-emerald-400">HMAC-SHA256 Enforced</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3">
                    <span className="text-slate-400">API Health Endpoint</span>
                    <Link href="/api/v1/health" className="font-medium text-indigo-400 hover:text-indigo-300">
                      /api/v1/health →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {section === "audit" && (
            <div className="rounded-2xl border border-white/10 bg-[#111623] p-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-slate-400">
                      <th className="py-3 pr-4">Action</th>
                      <th className="py-3 px-4">Resource</th>
                      <th className="py-3 px-4">Entity ID</th>
                      <th className="py-3 pl-4 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {activeAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-4 font-medium text-white">{log.action}</td>
                        <td className="py-3 px-4 text-xs text-slate-300">{log.entityType}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-400">{log.entityId || "—"}</td>
                        <td className="py-3 pl-4 text-right text-xs text-slate-400">{formatDate(log.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
      {editingTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">
                Edit Hotel: {editingTenant.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTenant(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleSaveEditTenant} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">Hotel / Tenant Name</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as "ACTIVE" | "SUSPENDED")}
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">
                  Hotel Manager Email (optional)
                </label>
                <input
                  type="email"
                  placeholder="manager@hotel.com"
                  value={editManagerEmail}
                  onChange={(e) => setEditManagerEmail(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">Website URL</label>
                  <input
                    type="url"
                    placeholder="https://yourhotel.com"
                    value={editWebsiteUrl}
                    onChange={(e) => setEditWebsiteUrl(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">UPI ID</label>
                  <input
                    type="text"
                    placeholder="hotel@upi"
                    value={editUpiId}
                    onChange={(e) => setEditUpiId(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">Logo URL</label>
                <input
                  type="url"
                  placeholder="https://yourhotel.com/logo.png"
                  value={editLogoUrl}
                  onChange={(e) => setEditLogoUrl(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTenant(null)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {integrationProperty && (() => {
        const webOrigin = typeof window !== "undefined" ? window.location.origin : "https://your-booking-domain.com";
        const widgetOrigin = process.env.NEXT_PUBLIC_WIDGET_ORIGIN ?? "http://localhost:5174";
        const hostedUrl = `${webOrigin}/book/${integrationProperty.slug}`;
        const iframeSnippet = `<iframe src="${hostedUrl}" width="100%" height="800" frameborder="0" title="Book ${integrationProperty.name}"></iframe>`;
        const widgetSnippet = `<div id="quickbook-widget"></div>\n<script src="${widgetOrigin}/src/main.tsx" type="module" data-property-slug="${integrationProperty.slug}" data-target="quickbook-widget"></script>`;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    Website Integration — {integrationProperty.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Share either option below with the Hotel Manager and their web developer.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIntegrationProperty(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-6">
                {/* Option A */}
                <div className="rounded-xl border border-white/10 bg-slate-950/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">
                      Option A: Hosted Booking Page Link (Simplest)
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleCopyText("hosted-url", hostedUrl)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
                    >
                      {copiedKey === "hosted-url" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey === "hosted-url" ? "Copied!" : "Copy Link"}
                    </button>
                  </div>
                  <pre className="mt-2.5 overflow-x-auto rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-xs text-emerald-300">
                    {hostedUrl}
                  </pre>

                  <div className="mt-3 space-y-2 text-xs text-slate-300">
                    <p className="font-medium text-slate-200">Developer Integration Steps:</p>
                    <ol className="list-decimal space-y-1 pl-4 text-slate-400">
                      <li>
                        Link your hotel website&apos;s <span className="text-slate-200">&quot;Book Now&quot;</span> button directly to this URL.
                      </li>
                      <li>
                        Or embed the booking page inside any page using an <code className="text-slate-200">&lt;iframe&gt;</code>:
                      </li>
                    </ol>
                    <div className="relative mt-1.5">
                      <pre className="overflow-x-auto rounded-lg border border-white/10 bg-slate-900 px-3 py-2 pr-20 text-[11px] text-slate-300">
                        {iframeSnippet}
                      </pre>
                      <button
                        type="button"
                        onClick={() => handleCopyText("iframe", iframeSnippet)}
                        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded border border-white/10 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
                      >
                        {copiedKey === "iframe" ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        {copiedKey === "iframe" ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Option B */}
                <div className="rounded-xl border border-white/10 bg-slate-950/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">
                      Option B: Embeddable Widget Script
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleCopyText("widget", widgetSnippet)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
                    >
                      {copiedKey === "widget" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey === "widget" ? "Copied!" : "Copy Script"}
                    </button>
                  </div>
                  <pre className="mt-2.5 overflow-x-auto rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-xs text-amber-300">
                    {widgetSnippet}
                  </pre>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                    <p className="font-medium text-slate-200">Developer Integration Steps:</p>
                    <ol className="list-decimal space-y-1 pl-4 text-slate-400">
                      <li>
                        Paste <code className="text-slate-200">&lt;div id=&quot;quickbook-widget&quot;&gt;&lt;/div&gt;</code> where the booking widget should appear on the hotel&apos;s page.
                      </li>
                      <li>
                        Add the <code className="text-slate-200">&lt;script&gt;</code> tag right below it (or before <code className="text-slate-200">&lt;/body&gt;</code>).
                      </li>
                      <li>
                        Keep <code className="text-slate-200">data-property-slug=&quot;{integrationProperty.slug}&quot;</code> unchanged so it loads this hotel&apos;s rooms &amp; rates.
                      </li>
                    </ol>
                  </div>
                </div>

                {/* Live Sync Note */}
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                  <p className="font-semibold text-emerald-300">Real-Time Inventory &amp; Details Sync</p>
                  <p className="mt-1 text-emerald-100/80">
                    Both options fetch live rooms, rates, and property details directly from the shared database API. Any update saved by the Hotel Manager in their dashboard reflects immediately on the booking page—no manual sync or rebuild required.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex justify-end border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setIntegrationProperty(null)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/5"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

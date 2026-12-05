"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Menu,
  X,
  Building2,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  active?: boolean;
  onClick?: () => void;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface AppShellProps {
  children: React.ReactNode;
  navItems: NavItem[];
  contextLabel: string;
  contextSublabel?: string;
  breadcrumbs?: BreadcrumbItem[];
  pageTitle?: string;
  headerActions?: React.ReactNode;
  userEmail?: string;
  userRole?: string;
  hidePlatformLinks?: boolean;
  onOpenProfile?: () => void;
  onLogout?: () => void;
}

export function AppShell({
  children,
  navItems,
  contextLabel,
  contextSublabel,
  breadcrumbs,
  pageTitle,
  headerActions,
  userEmail = "admin@hotelflow.io",
  userRole = "Workspace Admin",
  hidePlatformLinks = false,
  onOpenProfile,
  onLogout,
}: AppShellProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);

  React.useEffect(() => {
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("hf_auth") : null;
    const handleLogoutEvent = () => {
      window.location.href = "/login";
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

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#0B1120] text-slate-300">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm shadow-sm">
            HF
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white tracking-tight">
                HotelFlow
              </span>
              <span className="block truncate text-[11px] text-slate-400">
                Booking Engine SaaS
              </span>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Context Selector / Pill */}
      {(!collapsed || isMobile) && (
        <div className="px-3 pt-4 pb-2">
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 shrink-0 text-indigo-400" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{contextLabel}</p>
                {contextSublabel && (
                  <p className="truncate text-[11px] text-slate-400">{contextSublabel}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Nav Items */}
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const classes = cn(
            "group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            item.active
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-slate-300 hover:bg-white/10 hover:text-white",
            collapsed && !isMobile && "justify-center px-2"
          );

          const inner = (
            <>
              <Icon className="h-4 w-4 shrink-0" />
              {(!collapsed || isMobile) && (
                <>
                  <span className="flex-1 truncate text-left">{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        item.active
                          ? "bg-white/20 text-white"
                          : "bg-white/10 text-slate-300"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </>
          );

          if (item.href) {
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => isMobile && setMobileOpen(false)}
                className={classes}
                title={collapsed && !isMobile ? item.label : undefined}
              >
                {inner}
              </Link>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                item.onClick?.();
                if (isMobile) setMobileOpen(false);
              }}
              className={classes}
              title={collapsed && !isMobile ? item.label : undefined}
            >
              {inner}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      {(!collapsed || isMobile) && (
        <div className="border-t border-white/10 p-3">
          <Link
            href="/onboarding"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
          >
            + Onboard New Hotel
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:block shrink-0 border-r border-slate-200 transition-all duration-200",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              {breadcrumbs && breadcrumbs.length > 0 ? (
                <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
                  {breadcrumbs.map((bc, idx) => (
                    <React.Fragment key={bc.label}>
                      {idx > 0 && <span>/</span>}
                      {bc.href ? (
                        <Link href={bc.href} className="hover:text-slate-900 truncate">
                          {bc.label}
                        </Link>
                      ) : (
                        <span className="font-medium text-slate-900 truncate">{bc.label}</span>
                      )}
                    </React.Fragment>
                  ))}
                </nav>
              ) : null}
              {pageTitle && (
                <h1 className="truncate text-sm sm:text-base font-semibold text-slate-900">
                  {pageTitle}
                </h1>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {headerActions}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-600" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg z-40">
                  <p className="text-xs font-semibold text-slate-900">Notifications</p>
                  <p className="mt-2 text-xs text-slate-500">
                    All systems operational. New bookings and webhook events will appear here.
                  </p>
                </div>
              )}
            </div>

            {/* Help */}
            <Link
              href="/onboarding"
              className="hidden sm:inline-flex rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Help and onboarding"
              title="Onboarding & Setup"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>

            {/* Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                  <User className="h-3.5 w-3.5" />
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">{userRole}</span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-lg z-40">
                  <p className="text-xs font-semibold text-slate-900 truncate">{userRole}</p>
                  <p className="text-[11px] text-slate-500 truncate">{userEmail}</p>
                  <div className="mt-2 border-t border-slate-100 pt-2 space-y-1">
                    {!hidePlatformLinks && (
                      <>
                        <Link
                          href="/admin"
                          className="block rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
                        >
                          Platform Super Admin
                        </Link>
                        <Link
                          href="/onboarding"
                          className="block rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
                        >
                          Hotel Onboarding
                        </Link>
                      </>
                    )}
                    {onOpenProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onOpenProfile();
                        }}
                        className="w-full text-left block rounded-md px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
                      >
                        Profile &amp; Reset Password
                      </button>
                    )}
                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          if (typeof BroadcastChannel !== "undefined") {
                            const ch = new BroadcastChannel("hf_auth");
                            ch.postMessage({ type: "LOGOUT" });
                            ch.close();
                          }
                          try {
                            localStorage.setItem("hf_logout_event", String(Date.now()));
                          } catch {}
                          onLogout();
                        }}
                        className="w-full text-left block rounded-md px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        Logout
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

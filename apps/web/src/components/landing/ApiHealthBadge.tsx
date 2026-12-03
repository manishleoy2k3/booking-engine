"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type HealthState = "checking" | "healthy" | "degraded";

export function ApiHealthBadge({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<HealthState>("checking");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/health", { cache: "no-store" })
      .then((res) => {
        if (!active) return;
        setStatus(res.ok ? "healthy" : "degraded");
      })
      .catch(() => {
        if (!active) return;
        setStatus("degraded");
      });
    return () => {
      active = false;
    };
  }, []);

  const dotClass =
    status === "healthy"
      ? "bg-emerald-500"
      : status === "degraded"
        ? "bg-amber-500"
        : "bg-slate-400 animate-pulse";

  const label =
    status === "healthy"
      ? compact
        ? "API Operational"
        : "API v1 Operational"
      : status === "degraded"
        ? "API Degraded"
        : "Checking API...";

  return (
    <Link
      href="/api/v1/health"
      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}

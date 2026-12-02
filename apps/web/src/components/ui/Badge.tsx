import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "neutral" | "success" | "warning" | "danger" | "indigo";

const variantStyles: Record<BadgeVariant, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function statusToBadgeVariant(status: string): BadgeVariant {
  const s = status.toUpperCase();
  if (["ACTIVE", "CONFIRMED", "PAID", "COMPLETED", "CHECKED_IN", "AVAILABLE"].includes(s)) {
    return "success";
  }
  if (["PENDING", "PENDING_PAYMENT", "ONBOARDING", "TRIAL", "DRAFT"].includes(s)) {
    return "warning";
  }
  if (["SUSPENDED", "CANCELLED", "FAILED", "CLOSED", "INACTIVE"].includes(s)) {
    return "danger";
  }
  return "neutral";
}

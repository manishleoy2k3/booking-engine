import React from "react";

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
  dark?: boolean;
}

export function BrandLogo({ className = "", showWordmark = true, dark = false }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className="h-8 w-8 shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hf-brand-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#hf-brand-grad)" />
        <path
          d="M18 46V20C18 18.8954 18.8954 18 20 18H25C26.1046 18 27 18.8954 27 20V29H37V20C37 18.8954 37.8954 18 39 18H44C45.1046 18 46 18.8954 46 20V46C46 47.1046 45.1046 48 44 48H39C37.8954 48 37 47.1046 37 46V36H27V46C27 47.1046 26.1046 48 25 48H20C18.8954 48 18 47.1046 18 46Z"
          fill="#FFFFFF"
        />
        <circle cx="48" cy="16" r="5" fill="#F59E0B" />
      </svg>
      {showWordmark && (
        <span className={`text-lg font-bold tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>
          Hotel<span className="text-indigo-500">Flow</span>
        </span>
      )}
    </span>
  );
}

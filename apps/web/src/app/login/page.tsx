"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, ShieldCheck, ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole =
    searchParams?.get("role") === "platform_admin" ? "platform_admin" : "hotel_manager";
  const initialSlug = searchParams?.get("propertySlug") || "";
  const initialEmail = searchParams?.get("email") || "";
  const isSetupMode = searchParams?.get("setup") === "1";
  const nextUrl = searchParams?.get("next");

  const [role, setRole] = useState<"hotel_manager" | "platform_admin">(initialRole);
  const [propertySlug, setPropertySlug] = useState(initialSlug);
  const [email, setEmail] = useState(
    initialEmail ||
      (initialRole === "platform_admin"
        ? ""
        : initialSlug
          ? `desk@${initialSlug}.hotelflow.io`
          : "")
  );
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotMode, setForgotMode] = useState(isSetupMode);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          role,
          propertySlug: role === "hotel_manager" ? propertySlug.trim() : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid credentials.");
        return;
      }
      const isNextCompatible =
        nextUrl &&
        nextUrl.startsWith("/") &&
        !(role === "hotel_manager" && nextUrl.startsWith("/admin")) &&
        !(role === "platform_admin" && nextUrl.startsWith("/dashboard"));
      const target = isNextCompatible ? nextUrl : json.data.redirectTo;
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResetMsg(null);
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          email: email.trim(),
          propertySlug: role === "hotel_manager" ? propertySlug.trim() : undefined,
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to reset password.");
        return;
      }
      setResetMsg(json.data.message);
      setForgotMode(false);
      setPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-slate-100 to-indigo-200 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md mb-6">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </a>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm">
            HF
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">HotelFlow Sign In</h1>
            <p className="text-xs text-slate-500">
              Authenticate to access Hotel Admin or Platform Admin
            </p>
          </div>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Card>
          <CardHeader className="pb-4">
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1 mb-3">
              <button
                type="button"
                onClick={() => {
                  setRole("hotel_manager");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                  role === "hotel_manager"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Hotel Manager
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("platform_admin");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                  role === "platform_admin"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Platform Admin
              </button>
            </div>
            <CardTitle className="text-base">
              {role === "hotel_manager" ? "Hotel Manager Login" : "Platform Admin Login"}
            </CardTitle>
            <CardDescription>
              {role === "hotel_manager"
                ? "Enter your hotel property id, manager email, and password."
                : "Enter your Platform Super Admin credentials."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {forgotMode ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                {role === "hotel_manager" && (
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-700">
                      Property Id
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. my-hotel-slug"
                      value={propertySlug}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPropertySlug(val);
                        if (!email || email.endsWith(".hotelflow.io")) {
                          setEmail(val ? `desk@${val.trim().toLowerCase()}.hotelflow.io` : "");
                        }
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    placeholder={
                      role === "hotel_manager"
                        ? "desk@your-hotel-slug.hotelflow.io"
                        : "admin@hotelflow.io"
                    }
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Resetting..." : "Reset Password"}
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setError(null);
                  }}
                  className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Back to Sign In
                </button>
              </form>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {role === "hotel_manager" && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Property Slug
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. my-hotel-id"
                    value={propertySlug}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPropertySlug(val);
                      if (!email || email.endsWith(".hotelflow.io")) {
                        setEmail(val ? `desk@${val.trim().toLowerCase()}.hotelflow.io` : "");
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500">
                    Default login: desk@&lt;property-id&gt;.hotelflow.io / Hotel@123456
                  </p>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  required
                  placeholder={
                    role === "hotel_manager"
                      ? "desk@your-hotel-slug.hotelflow.io"
                      : "admin@hotelflow.io"
                  }
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {resetMsg && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                  {resetMsg}
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                <Lock className="h-3.5 w-3.5" />
                {loading ? "Signing in..." : "Sign In"}
              </Button>

              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setError(null);
                  setResetMsg(null);
                }}
                className="w-full text-center text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Forgot password?
              </button>
            </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gradient-to-br from-indigo-100 via-slate-100 to-indigo-200" />}>
      <LoginForm />
    </Suspense>
  );
}

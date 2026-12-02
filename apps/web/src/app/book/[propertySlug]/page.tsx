"use client";

import { useState } from "react";
import { useParams } from "next/navigation";

interface RoomAvailabilityResult {
  roomTypeId: string;
  name: string;
  slug: string;
  maxAdults: number;
  maxChildren: number;
  baseRateMinor: number;
  availableRooms: number;
  isAvailable: boolean;
}

export default function HostedBookingPage() {
  const params = useParams<{ propertySlug: string }>();
  const propertySlug = params?.propertySlug ?? "hotel-baidyanatham-inn";

  const [checkIn, setCheckIn] = useState("2026-12-15");
  const [checkOut, setCheckOut] = useState("2026-12-17");
  const [rooms, setRooms] = useState(1);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RoomAvailabilityResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/availability?propertySlug=${encodeURIComponent(propertySlug)}&checkIn=${checkIn}&checkOut=${checkOut}&rooms=${rooms}`
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to search availability");
        setResults([]);
      } else {
        setResults(json.data?.roomTypes ?? []);
      }
    } catch {
      setError("Network error while checking availability");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-gradient-to-r from-rose-600 via-pink-600 to-indigo-700 text-white shadow-md">
        <div className="max-w-4xl mx-auto px-6 py-8 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-100">
              Official Direct Booking
            </span>
            <h1 className="font-bold text-2xl sm:text-3xl capitalize mt-1">
              {propertySlug.replaceAll("-", " ")}
            </h1>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white/20 text-white border border-white/30">
            Best Rate Guaranteed
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 -mt-5 pb-12 space-y-6">
        <form
          onSubmit={handleSearch}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-lg grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
        >
          <label className="block text-sm">
            <span className="text-slate-700 font-semibold">Check-in</span>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-700 font-semibold">Check-out</span>
            <input
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-700 font-semibold">Rooms</span>
            <input
              type="number"
              min={1}
              max={10}
              value={rooms}
              onChange={(e) => setRooms(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white text-sm font-semibold shadow-sm hover:from-rose-500 hover:to-pink-500 disabled:opacity-50 transition-all"
          >
            {loading ? "Searching..." : "Search Rooms"}
          </button>
        </form>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {results.map((rt) => (
            <div
              key={rt.roomTypeId}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <h3 className="font-bold text-lg text-slate-900">{rt.name}</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Max {rt.maxAdults} Adults, {rt.maxChildren} Children • {rt.availableRooms} rooms left
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-slate-900">
                  ₹{(rt.baseRateMinor / 100).toLocaleString("en-IN")}
                  <span className="text-xs font-normal text-slate-500"> / night</span>
                </p>
                <span
                  className={`inline-block mt-1.5 text-xs font-semibold px-3 py-1 rounded-full ${
                    rt.isAvailable
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {rt.isAvailable ? "Available" : "Sold Out"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

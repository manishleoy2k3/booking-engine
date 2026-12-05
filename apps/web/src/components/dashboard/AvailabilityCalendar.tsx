"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

type ViewMode = "weekly" | "monthly" | "yearly";

interface RoomTypeOption {
  id: string;
  name: string;
  totalRooms: number;
}

interface InventoryRow {
  roomTypeId: string;
  date: string;
  totalSellable: number;
  blockedCount: number;
  bookedCount: number;
  heldCount: number;
}

interface AvailabilityCalendarProps {
  propertySlug: string;
  roomTypes: RoomTypeOption[];
}

function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

function enumerateDates(startIso: string, endIso: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso}T00:00:00`);
  while (cursor <= end) {
    dates.push(toIsoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export function AvailabilityCalendar({ propertySlug, roomTypes }: AvailabilityCalendarProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("weekly");
  const [anchorDate, setAnchorDate] = useState<Date>(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  });

  const [inventoryMap, setInventoryMap] = useState<Record<string, InventoryRow>>({});
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Bulk update state
  const [bulkRoomTypeId, setBulkRoomTypeId] = useState<string>(roomTypes[0]?.id ?? "");
  const [bulkStartDate, setBulkStartDate] = useState<string>(() => toIsoDate(new Date()));
  const [bulkEndDate, setBulkEndDate] = useState<string>(() => toIsoDate(addDays(new Date(), 6)));
  const [bulkCount, setBulkCount] = useState<number>(roomTypes[0]?.totalRooms ?? 1);

  useEffect(() => {
    if (!bulkRoomTypeId && roomTypes[0]) {
      setBulkRoomTypeId(roomTypes[0].id);
      setBulkCount(roomTypes[0].totalRooms);
    }
  }, [bulkRoomTypeId, roomTypes]);

  const { startIso, endIso, visibleDates, periodLabel } = useMemo(() => {
    if (viewMode === "weekly") {
      const start = new Date(anchorDate);
      const end = addDays(start, 6);
      const sIso = toIsoDate(start);
      const eIso = toIsoDate(end);
      return {
        startIso: sIso,
        endIso: eIso,
        visibleDates: enumerateDates(sIso, eIso),
        periodLabel: `${start.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} – ${end.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`,
      };
    }

    if (viewMode === "monthly") {
      const year = anchorDate.getFullYear();
      const month = anchorDate.getMonth();
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0);
      const sIso = toIsoDate(start);
      const eIso = toIsoDate(end);
      return {
        startIso: sIso,
        endIso: eIso,
        visibleDates: enumerateDates(sIso, eIso),
        periodLabel: start.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      };
    }

    // Yearly
    const year = anchorDate.getFullYear();
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    return {
      startIso: toIsoDate(start),
      endIso: toIsoDate(end),
      visibleDates: [] as string[],
      periodLabel: `${year}`,
    };
  }, [anchorDate, viewMode]);

  const fetchInventory = useCallback(async () => {
    if (roomTypes.length === 0) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/v1/inventory?propertySlug=${encodeURIComponent(propertySlug)}&startDate=${startIso}&endDate=${endIso}`
      );
      const json = await res.json();
      if (res.ok && json?.data?.inventory) {
        const nextMap: Record<string, InventoryRow> = {};
        for (const row of json.data.inventory as InventoryRow[]) {
          nextMap[`${row.roomTypeId}:${row.date}`] = row;
        }
        setInventoryMap(nextMap);
      }
    } catch {
      setStatusMsg("Failed to load inventory.");
    } finally {
      setLoading(false);
    }
  }, [endIso, propertySlug, roomTypes.length, startIso]);

  useEffect(() => {
    void fetchInventory();
  }, [fetchInventory]);

  function handleNavigate(direction: -1 | 1) {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (viewMode === "weekly") next.setDate(next.getDate() + direction * 7);
      else if (viewMode === "monthly") next.setMonth(next.getMonth() + direction);
      else next.setFullYear(next.getFullYear() + direction);
      return next;
    });
  }

  async function handleSaveEdits() {
    const entries = Object.entries(edits);
    if (entries.length === 0) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const updates = entries.map(([key, totalSellable]) => {
        const [roomTypeId, date] = key.split(":");
        return { roomTypeId, date, totalSellable };
      });
      const res = await fetch("/api/v1/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertySlug, updates }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMsg(json.error ?? "Failed to save availability.");
        return;
      }
      setEdits({});
      setStatusMsg(`Saved ${updates.length} date update(s).`);
      await fetchInventory();
    } catch {
      setStatusMsg("Network error while saving availability.");
    } finally {
      setSaving(false);
    }
  }

  async function handleBulkApply() {
    if (!bulkRoomTypeId || !bulkStartDate || !bulkEndDate) return;
    const dates = enumerateDates(bulkStartDate, bulkEndDate);
    if (dates.length === 0 || dates.length > 370) {
      setStatusMsg("Please select a valid date range (up to 370 days).");
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    try {
      const updates = dates.map((date) => ({
        roomTypeId: bulkRoomTypeId,
        date,
        totalSellable: Math.max(0, Number(bulkCount) || 0),
      }));
      const res = await fetch("/api/v1/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertySlug, updates }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMsg(json.error ?? "Failed to apply bulk update.");
        return;
      }
      setEdits({});
      setStatusMsg(`Updated ${dates.length} day(s) for selected room.`);
      await fetchInventory();
    } catch {
      setStatusMsg("Network error during bulk update.");
    } finally {
      setSaving(false);
    }
  }

  if (roomTypes.length === 0) {
    return (
      <Card>
        <CardContent className="pt-5">
          <EmptyState
            icon={Calendar}
            title="No room categories configured"
            description="Add room categories to view and edit daily inventory and availability."
          />
        </CardContent>
      </Card>
    );
  }

  const pendingCount = Object.keys(edits).length;

  return (
    <div className="space-y-4">
      {/* Controls & View Switcher */}
      <Card>
        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {(["weekly", "monthly", "yearly"] as ViewMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    viewMode === mode
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => handleNavigate(-1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[160px] text-center text-sm font-semibold text-slate-900">
                {periodLabel}
              </span>
              <Button size="sm" variant="outline" onClick={() => handleNavigate(1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const now = new Date();
                  now.setHours(0, 0, 0, 0);
                  setAnchorDate(now);
                }}
              >
                Today
              </Button>
            </div>

            {pendingCount > 0 && (
              <Button size="sm" onClick={handleSaveEdits} loading={saving}>
                <Save className="h-3.5 w-3.5" />
                Save Changes ({pendingCount})
              </Button>
            )}
          </div>

          {/* Bulk Range Update */}
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs">
            <div className="space-y-1">
              <label className="block font-medium text-slate-600">Room Type</label>
              <select
                value={bulkRoomTypeId}
                onChange={(e) => setBulkRoomTypeId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block font-medium text-slate-600">From</label>
              <input
                type="date"
                value={bulkStartDate}
                onChange={(e) => setBulkStartDate(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-medium text-slate-600">To</label>
              <input
                type="date"
                value={bulkEndDate}
                onChange={(e) => setBulkEndDate(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-medium text-slate-600">Sellable Rooms</label>
              <input
                type="number"
                min={0}
                max={500}
                value={bulkCount}
                onChange={(e) => setBulkCount(Math.max(0, Number(e.target.value) || 0))}
                className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <Button size="sm" variant="outline" onClick={handleBulkApply} disabled={saving}>
              Apply to Range
            </Button>
          </div>

          {statusMsg && (
            <p className="text-xs font-medium text-indigo-600">{statusMsg}</p>
          )}
        </CardContent>
      </Card>

      {/* Calendar Grid */}
      <Card>
        <CardContent className="pt-5">
          {loading ? (
            <p className="py-8 text-center text-xs text-slate-500">Loading availability...</p>
          ) : viewMode === "yearly" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {Array.from({ length: 12 }).map((_, monthIdx) => {
                const year = anchorDate.getFullYear();
                const mDate = new Date(year, monthIdx, 1);
                const monthName = mDate.toLocaleDateString("en-IN", { month: "long" });
                const monthPrefix = `${year}-${String(monthIdx + 1).padStart(2, "0")}`;
                const customCount = Object.keys(inventoryMap).filter((k) =>
                  k.includes(`:${monthPrefix}`)
                ).length;

                return (
                  <button
                    key={monthIdx}
                    type="button"
                    onClick={() => {
                      setAnchorDate(new Date(year, monthIdx, 1));
                      setViewMode("monthly");
                    }}
                    className="rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                  >
                    <p className="text-sm font-semibold text-slate-900">{monthName}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {customCount > 0
                        ? `${customCount} custom date override(s)`
                        : "Using default room counts"}
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-indigo-600">
                      Click to edit month →
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="sticky left-0 bg-white py-2.5 pr-4 font-medium min-w-[150px]">
                      Room Category
                    </th>
                    {visibleDates.map((dateIso) => {
                      const d = new Date(`${dateIso}T00:00:00`);
                      return (
                        <th key={dateIso} className="py-2.5 px-1.5 text-center font-medium min-w-[74px]">
                          <div>{d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</div>
                          <div className="text-[10px] text-slate-400">
                            {d.toLocaleDateString("en-IN", { weekday: "short" })}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {roomTypes.map((rt) => (
                    <tr key={rt.id}>
                      <td className="sticky left-0 bg-white py-3 pr-4 font-medium text-slate-900">
                        {rt.name}
                      </td>
                      {visibleDates.map((dateIso) => {
                        const key = `${rt.id}:${dateIso}`;
                        const row = inventoryMap[key];
                        const currentSellable =
                          edits[key] ?? row?.totalSellable ?? rt.totalRooms;
                        const bookedOrHeld = (row?.bookedCount ?? 0) + (row?.heldCount ?? 0);
                        const isEdited = edits[key] !== undefined;

                        return (
                          <td key={dateIso} className="py-2 px-1 text-center">
                            <input
                              type="number"
                              min={0}
                              max={500}
                              value={currentSellable}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                setEdits((prev) => ({ ...prev, [key]: val }));
                              }}
                              className={`w-14 rounded-md border px-1.5 py-1 text-center text-xs font-medium ${
                                isEdited
                                  ? "border-indigo-500 bg-indigo-50 text-indigo-900"
                                  : "border-slate-200 bg-white text-slate-900"
                              }`}
                            />
                            {bookedOrHeld > 0 && (
                              <div className="mt-0.5 text-[10px] text-amber-600">
                                {bookedOrHeld} booked
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { describe, expect, it } from "vitest";
import { computeAvailableRooms, enumerateStayNights } from "./availability";

describe("Availability Engine", () => {
  it("enumerates nights with exclusive check-out date", () => {
    expect(enumerateStayNights("2026-12-10", "2026-12-13")).toEqual([
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
    ]);
  });

  it("returns minimum available across requested nights", () => {
    const avail = computeAvailableRooms(
      [
        { date: "2026-12-10", totalSellable: 10, blockedCount: 1, bookedCount: 5, heldCount: 1 }, // 3
        { date: "2026-12-11", totalSellable: 10, blockedCount: 0, bookedCount: 8, heldCount: 1 }, // 1
      ],
      10,
      2
    );
    expect(avail).toBe(1);
  });

  it("falls back to totalRooms when daily_inventory rows are missing", () => {
    const avail = computeAvailableRooms([], 8, 2);
    expect(avail).toBe(8);
  });
});

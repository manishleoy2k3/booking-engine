export interface DailyInventorySnapshot {
  date: string; // YYYY-MM-DD
  totalSellable: number;
  blockedCount: number;
  bookedCount: number;
  heldCount: number;
  closedToArrival?: boolean;
  closedToDeparture?: boolean;
}

/**
 * Generates YYYY-MM-DD date strings for [checkIn, checkOut) (check-out is exclusive).
 */
export function enumerateStayNights(checkIn: string, checkOut: string): string[] {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new Error("Invalid check-in/check-out date range");
  }

  const nights: string[] = [];
  const cursor = new Date(start);
  while (cursor < end) {
    nights.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return nights;
}

export function computeAvailableRooms(
  nights: DailyInventorySnapshot[],
  fallbackTotalRooms: number,
  requestedNightsCount: number
): number {
  if (nights.length < requestedNightsCount) {
    // Missing daily_inventory rows default to fallbackTotalRooms
    const minExisting = nights.reduce((min, n) => {
      const avail = Math.max(0, n.totalSellable - n.blockedCount - n.bookedCount - n.heldCount);
      return Math.min(min, avail);
    }, fallbackTotalRooms);
    return minExisting;
  }

  return nights.reduce((min, n) => {
    const avail = Math.max(0, n.totalSellable - n.blockedCount - n.bookedCount - n.heldCount);
    return Math.min(min, avail);
  }, Number.POSITIVE_INFINITY);
}

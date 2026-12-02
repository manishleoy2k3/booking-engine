// Temporary demo data for UI/UX visualization. Safe to delete after verification.

export const DEMO_TENANTS = [
  {
    id: "demo-t-1",
    name: "Baidyanatham Hospitality",
    slug: "baidyanatham-hospitality",
    status: "ACTIVE",
    createdAt: "2026-10-12T09:30:00.000Z",
    properties: [
      { id: "demo-p-1", name: "Hotel Baidyanatham Inn", slug: "hotel-baidyanatham-inn", status: "ACTIVE" },
    ],
  },
  {
    id: "demo-t-2",
    name: "Aurum Grand Resorts",
    slug: "aurum-grand-resorts",
    status: "ACTIVE",
    createdAt: "2026-10-28T14:15:00.000Z",
    properties: [
      { id: "demo-p-2", name: "Aurum Palace Jaipur", slug: "aurum-palace-jaipur", status: "ACTIVE" },
      { id: "demo-p-3", name: "Aurum Lakeview Udaipur", slug: "aurum-lakeview-udaipur", status: "ACTIVE" },
    ],
  },
  {
    id: "demo-t-3",
    name: "Coastal Crest Hotels",
    slug: "coastal-crest-hotels",
    status: "ACTIVE",
    createdAt: "2026-11-05T11:00:00.000Z",
    properties: [
      { id: "demo-p-4", name: "Coastal Crest Goa", slug: "coastal-crest-goa", status: "ACTIVE" },
    ],
  },
  {
    id: "demo-t-4",
    name: "Himalayan Pine Retreats",
    slug: "himalayan-pine-retreats",
    status: "PENDING",
    createdAt: "2026-11-19T16:45:00.000Z",
    properties: [
      { id: "demo-p-5", name: "Pine Ridge Shimla", slug: "pine-ridge-shimla", status: "PENDING" },
    ],
  },
  {
    id: "demo-t-5",
    name: "Metro Stay Suites",
    slug: "metro-stay-suites",
    status: "ACTIVE",
    createdAt: "2026-11-27T08:20:00.000Z",
    properties: [
      { id: "demo-p-6", name: "Metro Stay Bengaluru", slug: "metro-stay-bengaluru", status: "ACTIVE" },
    ],
  },
];

export const DEMO_PLANS = [
  { id: "demo-plan-1", code: "STARTER", name: "Starter", monthlyPriceMinor: 499900, maxRooms: 25, maxProperties: 1 },
  { id: "demo-plan-2", code: "GROWTH", name: "Growth", monthlyPriceMinor: 1299900, maxRooms: 100, maxProperties: 5 },
  { id: "demo-plan-3", code: "ENTERPRISE", name: "Enterprise", monthlyPriceMinor: 2999900, maxRooms: 500, maxProperties: 25 },
];

export const DEMO_AUDIT_LOGS = [
  { id: "demo-a-1", action: "TENANT_CREATED", entityType: "Tenant", entityId: "demo-t-5", createdAt: "2026-11-27T08:20:00.000Z" },
  { id: "demo-a-2", action: "PROPERTY_PUBLISHED", entityType: "Property", entityId: "demo-p-4", createdAt: "2026-11-22T14:10:00.000Z" },
  { id: "demo-a-3", action: "WIDGET_ORIGIN_ADDED", entityType: "Property", entityId: "demo-p-1", createdAt: "2026-11-18T10:05:00.000Z" },
  { id: "demo-a-4", action: "SUBSCRIPTION_UPGRADED", entityType: "Tenant", entityId: "demo-t-2", createdAt: "2026-11-10T17:30:00.000Z" },
];

export const DEMO_ROOM_TYPES = [
  { id: "demo-rt-1", name: "Deluxe King Room", slug: "deluxe-king", totalRooms: 12, maxAdults: 2, maxChildren: 1, baseRateMinor: 450000, isActive: true },
  { id: "demo-rt-2", name: "Executive Suite", slug: "executive-suite", totalRooms: 6, maxAdults: 3, maxChildren: 2, baseRateMinor: 780000, isActive: true },
  { id: "demo-rt-3", name: "Family Twin Room", slug: "family-twin", totalRooms: 8, maxAdults: 4, maxChildren: 2, baseRateMinor: 620000, isActive: true },
];

export const DEMO_BOOKINGS = [
  {
    id: "demo-b-1",
    bookingReference: "HF-2026-8412",
    guestName: "Aarav Sharma",
    status: "CONFIRMED",
    checkInDate: new Date().toISOString(),
    checkOutDate: new Date(Date.now() + 2 * 86400000).toISOString(),
    totalAmountMinor: 1008000,
    currency: "INR",
  },
  {
    id: "demo-b-2",
    bookingReference: "HF-2026-8413",
    guestName: "Priya Nair",
    status: "CONFIRMED",
    checkInDate: new Date().toISOString(),
    checkOutDate: new Date(Date.now() + 3 * 86400000).toISOString(),
    totalAmountMinor: 1747200,
    currency: "INR",
  },
  {
    id: "demo-b-3",
    bookingReference: "HF-2026-8414",
    guestName: "Rohan Mehta",
    status: "PENDING",
    checkInDate: new Date(Date.now() + 86400000).toISOString(),
    checkOutDate: new Date(Date.now() + 4 * 86400000).toISOString(),
    totalAmountMinor: 1388800,
    currency: "INR",
  },
  {
    id: "demo-b-4",
    bookingReference: "HF-2026-8415",
    guestName: "Ananya Verma",
    status: "CONFIRMED",
    checkInDate: new Date(Date.now() - 2 * 86400000).toISOString(),
    checkOutDate: new Date().toISOString(),
    totalAmountMinor: 900000,
    currency: "INR",
  },
  {
    id: "demo-b-5",
    bookingReference: "HF-2026-8416",
    guestName: "Vikramaditya Rao",
    status: "CANCELLED",
    checkInDate: new Date(Date.now() + 5 * 86400000).toISOString(),
    checkOutDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    totalAmountMinor: 900000,
    currency: "INR",
  },
];

export const DEMO_AVAILABILITY_RESULTS = [
  {
    roomTypeId: "demo-rt-1",
    name: "Deluxe King Room",
    slug: "deluxe-king",
    maxAdults: 2,
    maxChildren: 1,
    baseRateMinor: 450000,
    availableRooms: 5,
    isAvailable: true,
  },
  {
    roomTypeId: "demo-rt-2",
    name: "Executive Suite",
    slug: "executive-suite",
    maxAdults: 3,
    maxChildren: 2,
    baseRateMinor: 780000,
    availableRooms: 2,
    isAvailable: true,
  },
  {
    roomTypeId: "demo-rt-3",
    name: "Family Twin Room",
    slug: "family-twin",
    maxAdults: 4,
    maxChildren: 2,
    baseRateMinor: 620000,
    availableRooms: 4,
    isAvailable: true,
  },
];

import { describe, expect, it } from "vitest";
import { calculateStayPrice } from "./engine";

describe("Pricing Engine (Integer Minor Units)", () => {
  it("calculates multi-night variable rates, extra person, discount, and exclusive GST", () => {
    const result = calculateStayPrice({
      nightlyRates: [
        { date: "2026-12-10", rateMinor: 250000 }, // ₹2,500
        { date: "2026-12-11", rateMinor: 300000 }, // ₹3,000
      ],
      rooms: 2,
      extraAdults: 1,
      extraChildren: 0,
      extraAdultMinor: 50000, // ₹500/night
      extraChildMinor: 25000,
      discountMinor: 100000, // ₹1,000
      taxRules: [{ name: "GST 12%", rateBps: 1200, isInclusive: false }],
    });

    // Room charges: (2500 + 3000) * 2 = 11000 INR = 1,100,000 paise
    expect(result.roomChargesMinor).toBe(1100000);
    // Extra person: 1 * 500 * 2 nights * 2 rooms = 2000 INR = 200,000 paise
    expect(result.extraPersonChargesMinor).toBe(200000);
    // Taxable: 1,300,000 - 100,000 = 1,200,000 paise
    expect(result.taxableAmountMinor).toBe(1200000);
    // GST 12%: 144,000 paise
    expect(result.totalTaxMinor).toBe(144000);
    // Total payable: 1,344,000 paise
    expect(result.totalPayableMinor).toBe(1344000);
  });

  it("handles inclusive tax without inflating total payable", () => {
    const result = calculateStayPrice({
      nightlyRates: [{ date: "2026-12-10", rateMinor: 112000 }],
      rooms: 1,
      extraAdults: 0,
      extraChildren: 0,
      extraAdultMinor: 0,
      extraChildMinor: 0,
      taxRules: [{ name: "GST 12% Incl", rateBps: 1200, isInclusive: true }],
    });

    expect(result.totalTaxMinor).toBe(12000);
    expect(result.totalPayableMinor).toBe(112000);
  });
});

export interface NightlyRateInput {
  date: string; // YYYY-MM-DD
  rateMinor: number;
}

export interface TaxRuleInput {
  name: string;
  rateBps: number; // 1200 = 12.00%
  isInclusive: boolean;
}

export interface PriceCalculationInput {
  nightlyRates: NightlyRateInput[];
  rooms: number;
  extraAdults: number;
  extraChildren: number;
  extraAdultMinor: number;
  extraChildMinor: number;
  discountMinor?: number;
  taxRules: TaxRuleInput[];
}

export interface PriceBreakdown {
  nights: number;
  roomChargesMinor: number;
  extraPersonChargesMinor: number;
  discountMinor: number;
  taxableAmountMinor: number;
  taxes: Array<{ name: string; amountMinor: number }>;
  totalTaxMinor: number;
  totalPayableMinor: number;
}

/**
 * Authoritative backend pricing calculator using integer minor units only.
 * Never uses floating-point arithmetic for currency.
 */
export function calculateStayPrice(input: PriceCalculationInput): PriceBreakdown {
  if (input.rooms <= 0 || input.nightlyRates.length === 0) {
    throw new Error("Rooms and nightlyRates must be positive");
  }

  const nights = input.nightlyRates.length;
  const perRoomSum = input.nightlyRates.reduce((acc, n) => acc + n.rateMinor, 0);
  const roomChargesMinor = perRoomSum * input.rooms;

  const extraPersonPerNight =
    input.extraAdults * input.extraAdultMinor + input.extraChildren * input.extraChildMinor;
  const extraPersonChargesMinor = extraPersonPerNight * nights * input.rooms;

  const grossMinor = roomChargesMinor + extraPersonChargesMinor;
  const discountMinor = Math.min(Math.max(0, input.discountMinor ?? 0), grossMinor);
  const taxableAmountMinor = grossMinor - discountMinor;

  const taxes = input.taxRules.map((rule) => {
    const amountMinor = rule.isInclusive
      ? Math.round((taxableAmountMinor * rule.rateBps) / (10000 + rule.rateBps))
      : Math.round((taxableAmountMinor * rule.rateBps) / 10000);
    return { name: rule.name, amountMinor };
  });

  const exclusiveTaxMinor = input.taxRules.reduce((acc, rule, idx) => {
    return rule.isInclusive ? acc : acc + taxes[idx].amountMinor;
  }, 0);

  const totalTaxMinor = taxes.reduce((acc, t) => acc + t.amountMinor, 0);
  const totalPayableMinor = taxableAmountMinor + exclusiveTaxMinor;

  return {
    nights,
    roomChargesMinor,
    extraPersonChargesMinor,
    discountMinor,
    taxableAmountMinor,
    taxes,
    totalTaxMinor,
    totalPayableMinor,
  };
}

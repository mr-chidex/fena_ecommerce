import {
  type CouponRecord,
  type DeliveryCountry,
  DeliveryCountry as DeliveryCountries,
  type OrderCurrency,
  type PricedLine,
  type PricedLineInput,
  type PriceQuote,
  type ProductCategory,
} from "./types.js";

// 2000 means 20%. 2300 means 23%.
export const VAT_RATE_BASIS_POINTS: Record<DeliveryCountry, number> = {
  [DeliveryCountries.GB]: 2000,
  [DeliveryCountries.IE]: 2300,
};

export function vatRateBasisPoints(country: DeliveryCountry): number {
  return VAT_RATE_BASIS_POINTS[country];
}

export function couponAppliesToCategory(
  couponCategory: ProductCategory | null,
  lineCategory: ProductCategory | null,
): boolean {
  if (couponCategory === null) {
    return true;
  }

  return couponCategory === lineCategory;
}

export function priceOrder(input: {
  deliveryCountry: DeliveryCountry;
  currency: OrderCurrency;
  coupon: Pick<CouponRecord, "code" | "discountPercentage" | "category"> | null;
  lines: PricedLineInput[];
}): PriceQuote {
  const vatBasisPoints = vatRateBasisPoints(input.deliveryCountry);
  const discountPercentage = input.coupon?.discountPercentage ?? 0;
  const discountCategory = input.coupon?.category ?? null;

  const lines = input.lines.map((line) =>
    priceLine(line, {
      discountPercentage: input.coupon && couponAppliesToCategory(discountCategory, line.category) ? discountPercentage : 0,
      vatBasisPoints,
    }),
  );

  const subtotalMinor = sum(lines, (line) => line.lineSubtotalMinor);
  const discountMinor = sum(lines, (line) => line.discountMinor);
  const vatMinor = sum(lines, (line) => line.vatMinor);

  return {
    deliveryCountry: input.deliveryCountry,
    currency: input.currency,
    vatRateBasisPoints: vatBasisPoints,
    couponCode: input.coupon?.code ?? null,
    discountPercentage: input.coupon ? discountPercentage : 0,
    discountCategory: input.coupon ? discountCategory : null,
    lines,
    subtotalMinor,
    discountMinor,
    vatMinor,
    totalMinor: subtotalMinor - discountMinor + vatMinor,
  };
}

function priceLine(
  line: PricedLineInput,
  rates: { discountPercentage: number; vatBasisPoints: number },
): PricedLine {
  const lineSubtotalMinor = line.unitPriceMinor * line.quantity;
  const discountMinor = roundedShare(lineSubtotalMinor, rates.discountPercentage, 100);
  const discountedMinor = lineSubtotalMinor - discountMinor;
  const vatMinor = roundedShare(discountedMinor, rates.vatBasisPoints, 10_000);

  return {
    ...line,
    lineSubtotalMinor,
    discountMinor,
    vatMinor,
    lineTotalMinor: discountedMinor + vatMinor,
  };
}

function roundedShare(amountMinor: number, numerator: number, denominator: number): number {
  return Math.round((amountMinor * numerator) / denominator);
}

function sum<T>(items: T[], value: (item: T) => number): number {
  return items.reduce((total, item) => total + value(item), 0);
}

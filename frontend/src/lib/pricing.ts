import type { DeliveryCountry, DiscountCoupon, OrderCurrency, Product, ProductCategory } from "../types";
import { priceForCurrency } from "./money";

// 2000 means 20%. 2300 means 23%.
const VAT_RATE_BASIS_POINTS: Record<DeliveryCountry, number> = {
  GB: 2000,
  IE: 2300,
};

export type PreviewLine = {
  productId: string;
  name: string;
  quantity: number;
  unitPriceMinor: number;
  lineSubtotalMinor: number;
  discountMinor: number;
  vatMinor: number;
  lineTotalMinor: number;
};

export type OrderPreview = {
  lines: PreviewLine[];
  subtotalMinor: number;
  discountMinor: number;
  vatMinor: number;
  totalMinor: number;
  vatRateBasisPoints: number;
};

export function previewOrder(input: {
  deliveryCountry: DeliveryCountry;
  currency: OrderCurrency;
  coupon: Pick<DiscountCoupon, "discountPercentage" | "category"> | null;
  items: { product: Product; quantity: number }[];
}): OrderPreview | null {
  const lines: PreviewLine[] = [];

  for (const item of input.items) {
    const unitPriceMinor = priceForCurrency(item.product, input.currency);
    if (unitPriceMinor === null) {
      return null;
    }

    const lineSubtotalMinor = unitPriceMinor * item.quantity;
    const applies =
      !input.coupon ||
      input.coupon.category === null ||
      input.coupon.category === item.product.category;
    const discountMinor = applies
      ? Math.round((lineSubtotalMinor * (input.coupon?.discountPercentage ?? 0)) / 100)
      : 0;
    const discountedMinor = lineSubtotalMinor - discountMinor;
    const vatBasisPoints = VAT_RATE_BASIS_POINTS[input.deliveryCountry];
    const vatMinor = Math.round((discountedMinor * vatBasisPoints) / 10_000);

    lines.push({
      productId: item.product.id,
      name: item.product.name,
      quantity: item.quantity,
      unitPriceMinor,
      lineSubtotalMinor,
      discountMinor,
      vatMinor,
      lineTotalMinor: discountedMinor + vatMinor,
    });
  }

  const subtotalMinor = sum(lines, (line) => line.lineSubtotalMinor);
  const discountMinor = sum(lines, (line) => line.discountMinor);
  const vatMinor = sum(lines, (line) => line.vatMinor);

  return {
    lines,
    subtotalMinor,
    discountMinor,
    vatMinor,
    totalMinor: subtotalMinor - discountMinor + vatMinor,
    vatRateBasisPoints: VAT_RATE_BASIS_POINTS[input.deliveryCountry],
  };
}

export function couponAppliesToCart(
  coupon: Pick<DiscountCoupon, "category">,
  categories: Array<ProductCategory | null>,
) {
  if (coupon.category === null) {
    return true;
  }

  return categories.some((category) => category === coupon.category);
}

function sum<T>(items: T[], value: (item: T) => number) {
  return items.reduce((total, item) => total + value(item), 0);
}

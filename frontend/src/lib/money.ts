import type { OrderCurrency } from "../types";

export function formatMinor(amountMinor: number, currency: OrderCurrency) {
  return new Intl.NumberFormat(currency === "GBP" ? "en-GB" : "en-IE", {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}

export function priceForCurrency(
  product: { gbpMinor: number | null; eurMinor: number | null },
  currency: OrderCurrency,
) {
  return currency === "GBP" ? product.gbpMinor : product.eurMinor;
}

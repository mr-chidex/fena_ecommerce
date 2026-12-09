import type {
  CouponRecord,
  CustomerRecord,
  OrderCurrency,
  OrderDraftResult,
  OrderLineRequest,
  PricedLineInput,
  ProductRecord,
} from "./types.js";

export function priceMinorForCurrency(product: ProductRecord, currency: OrderCurrency): number | null {
  const price = currency === "GBP" ? product.gbpMinor : product.eurMinor;
  return price === null ? null : price;
}

export function validateOrderDraft(input: {
  email: string;
  customer: CustomerRecord | null;
  currency: OrderCurrency;
  couponCode: string | null;
  coupon: CouponRecord | null;
  lines: OrderLineRequest[];
}): OrderDraftResult {
  if (!customerMatchesEmail(input.customer, input.email)) {
    return { ok: false, code: "customer_not_found" };
  }

  if (input.lines.length === 0) {
    return { ok: false, code: "empty_order" };
  }

  const pricedLines: PricedLineInput[] = [];

  for (const line of input.lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      return { ok: false, code: "invalid_quantity", productId: line.product.id };
    }

    const unitPriceMinor = priceMinorForCurrency(line.product, input.currency);
    if (unitPriceMinor === null) {
      return { ok: false, code: "product_not_priced", productId: line.product.id };
    }

    pricedLines.push({
      productId: line.product.id,
      productName: line.product.name,
      category: line.product.category,
      quantity: line.quantity,
      unitPriceMinor,
    });
  }

  const coupon = resolveCoupon(input.customer, input.couponCode, input.coupon);
  if (!coupon.ok) {
    return coupon;
  }

  const stockError = stockErrorFor(input.lines);
  if (stockError) {
    return stockError;
  }

  return { ok: true, lines: pricedLines, coupon: coupon.coupon };
}

function customerMatchesEmail(customer: CustomerRecord | null, email: string): customer is CustomerRecord {
  if (!customer) {
    return false;
  }

  return customer.email.trim().toLowerCase() === email.trim().toLowerCase();
}

function resolveCoupon(
  customer: CustomerRecord,
  couponCode: string | null,
  coupon: CouponRecord | null,
): { ok: true; coupon: CouponRecord | null } | { ok: false; code: "coupon_not_found" | "coupon_expired" } {
  const code = couponCode?.trim() ?? "";
  if (code === "") {
    return { ok: true, coupon: null };
  }

  if (!coupon || coupon.customerId !== customer.id || coupon.code !== code) {
    return { ok: false, code: "coupon_not_found" };
  }

  if (coupon.expired) {
    return { ok: false, code: "coupon_expired" };
  }

  return { ok: true, coupon };
}

function stockErrorFor(lines: OrderLineRequest[]): { ok: false; code: "insufficient_stock"; productId: string } | null {
  const quantityByProduct = new Map<string, { product: ProductRecord; quantity: number }>();

  for (const line of lines) {
    const current = quantityByProduct.get(line.product.id);
    if (current) {
      current.quantity += line.quantity;
    } else {
      quantityByProduct.set(line.product.id, { product: line.product, quantity: line.quantity });
    }
  }

  for (const { product, quantity } of quantityByProduct.values()) {
    if (product.allowSellingWhenOutOfStock) {
      continue;
    }

    if (quantity > product.inStock) {
      return { ok: false, code: "insufficient_stock", productId: product.id };
    }
  }

  return null;
}

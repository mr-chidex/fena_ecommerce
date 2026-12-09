import { describe, expect, it } from "vitest";
import { createOrderState, expirePayment, failPayment, refundOrder, succeedPayment } from "../src/domain/order-state.js";
import { priceOrder } from "../src/domain/pricing.js";
import { DeliveryCountry, OrderCurrency, ProductCategory } from "../src/domain/types.js";
import { validateOrderDraft } from "../src/domain/validation.js";
import type { CouponRecord, CustomerRecord, ProductRecord } from "../src/domain/types.js";

const customer: CustomerRecord = { id: "cust_gb", email: "maya.ellis@example.com" };

const chair: ProductRecord = {
  id: "prod_chair",
  name: "Oak dining chair",
  category: ProductCategory.furniture,
  inStock: 5,
  allowSellingWhenOutOfStock: false,
  gbpMinor: 1000,
  eurMinor: 1000,
};

const headphones: ProductRecord = {
  id: "prod_headphones",
  name: "Headphones",
  category: ProductCategory.electronics,
  inStock: 5,
  allowSellingWhenOutOfStock: false,
  gbpMinor: 1000,
  eurMinor: 1000,
};

function line(product: ProductRecord, unitPriceMinor = 1000) {
  return {
    productId: product.id,
    productName: product.name,
    category: product.category,
    quantity: 1,
    unitPriceMinor,
  };
}

describe("VAT by delivery country", () => {
  it("charges 20% VAT for a UK order", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.GB,
      currency: OrderCurrency.GBP,
      coupon: null,
      lines: [line(chair)],
    });

    expect(quote.vatRateBasisPoints).toBe(2000);
    expect(quote.subtotalMinor).toBe(1000);
    expect(quote.vatMinor).toBe(200);
    expect(quote.totalMinor).toBe(1200);
  });

  it("charges 23% VAT for an Ireland order", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.IE,
      currency: OrderCurrency.EUR,
      coupon: null,
      lines: [line(chair)],
    });

    expect(quote.vatRateBasisPoints).toBe(2300);
    expect(quote.vatMinor).toBe(230);
    expect(quote.totalMinor).toBe(1230);
  });
});

describe("coupon scope", () => {
  const lines = [line(chair), line(headphones)];

  it("discounts every line when the coupon has no category", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.GB,
      currency: OrderCurrency.GBP,
      coupon: { code: "WELCOME10", discountPercentage: 10, category: null },
      lines,
    });

    expect(quote.lines.map((priced) => priced.discountMinor)).toEqual([100, 100]);
    expect(quote.lines.map((priced) => priced.vatMinor)).toEqual([180, 180]);
    expect(quote.totalMinor).toBe(2160);
  });

  it("discounts only the matching category", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.GB,
      currency: OrderCurrency.GBP,
      coupon: { code: "SOFA10", discountPercentage: 10, category: ProductCategory.furniture },
      lines,
    });

    expect(quote.lines.map((priced) => priced.discountMinor)).toEqual([100, 0]);
    expect(quote.lines.map((priced) => priced.vatMinor)).toEqual([180, 200]);
    expect(quote.totalMinor).toBe(2280);
  });
});

describe("coupon eligibility", () => {
  const owned: CouponRecord = {
    code: "WELCOME10",
    customerId: customer.id,
    expired: false,
    discountPercentage: 10,
    category: null,
  };

  function draft(couponCode: string, coupon: CouponRecord) {
    return validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.GBP,
      couponCode,
      coupon,
      lines: [{ product: chair, quantity: 1 }],
    });
  }

  it("rejects an expired coupon", () => {
    expect(draft("TECH15", { ...owned, code: "TECH15", expired: true })).toEqual({
      ok: false,
      code: "coupon_expired",
    });
  });

  it("rejects a coupon that belongs to another customer", () => {
    expect(draft("WELCOME10", { ...owned, customerId: "someone_else" })).toEqual({
      ok: false,
      code: "coupon_not_found",
    });
  });
});

describe("currency price", () => {
  it("rejects a product with no price in the order currency", () => {
    const gbpOnly = validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.EUR,
      couponCode: null,
      coupon: null,
      lines: [{ product: { ...chair, eurMinor: null }, quantity: 1 }],
    });
    const eurOnly = validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.GBP,
      couponCode: null,
      coupon: null,
      lines: [{ product: { ...headphones, gbpMinor: null }, quantity: 1 }],
    });

    expect(gbpOnly).toEqual({ ok: false, code: "product_not_priced", productId: chair.id });
    expect(eurOnly).toEqual({ ok: false, code: "product_not_priced", productId: headphones.id });
  });
});

describe("stock when none is on hand", () => {
  function soldOut(allowSellingWhenOutOfStock: boolean) {
    return validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.GBP,
      couponCode: null,
      coupon: null,
      lines: [{ product: { ...chair, inStock: 0, allowSellingWhenOutOfStock }, quantity: 1 }],
    });
  }

  it("allows the sale when backorder is enabled", () => {
    expect(soldOut(true).ok).toBe(true);
  });

  it("blocks the sale when backorder is disabled", () => {
    expect(soldOut(false)).toEqual({ ok: false, code: "insufficient_stock", productId: chair.id });
  });
});

describe("minor-unit rounding", () => {
  it("rounds half a minor unit up for the discount and the VAT", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.GB,
      currency: OrderCurrency.GBP,
      coupon: { code: "ODD15", discountPercentage: 15, category: null },
      lines: [line(chair, 10)],
    });

    expect(quote.discountMinor).toBe(2);
    expect(quote.vatMinor).toBe(2);
    expect(quote.totalMinor).toBe(10);
  });
});

describe("invalid state transitions", () => {
  const createdAt = new Date("2026-12-09T09:00:00.000Z");
  const afterWindow = new Date("2026-12-09T09:10:00.000Z");

  it("refuses payment once the 10-minute window has closed", () => {
    const created = createOrderState(createdAt);

    expect(succeedPayment(created, afterWindow)).toEqual({ ok: false, code: "order_not_payable" });
    expect(failPayment(created, afterWindow)).toEqual({ ok: false, code: "order_not_payable" });
  });

  it("refuses to expire an order before the window closes or after it is paid", () => {
    const created = createOrderState(createdAt);
    const paid = succeedPayment(created, createdAt);

    expect(expirePayment(created, createdAt)).toEqual({ ok: false, code: "order_not_expirable" });
    expect(paid.ok && expirePayment(paid.state, afterWindow)).toEqual({ ok: false, code: "order_not_expirable" });
  });

  it("refuses a refund unless the order is paid, and refuses a second refund", () => {
    const created = createOrderState(createdAt);
    const paid = succeedPayment(created, createdAt);
    const refunded = paid.ok ? refundOrder(paid.state, afterWindow) : paid;

    expect(refundOrder(created, afterWindow)).toEqual({ ok: false, code: "order_not_refundable" });
    expect(refunded.ok && refundOrder(refunded.state, afterWindow)).toEqual({
      ok: false,
      code: "order_not_refundable",
    });
  });
});

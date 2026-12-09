import { describe, expect, it } from "vitest";
import { createOrderState, expirePayment, failPayment, refundOrder, succeedPayment } from "./order-state.js";
import { priceOrder } from "./pricing.js";
import { DeliveryCountry, OrderCurrency, ProductCategory } from "./types.js";
import { validateOrderDraft } from "./validation.js";
import type { CouponRecord, CustomerRecord, ProductRecord } from "./types.js";

const customer: CustomerRecord = { id: "cust_gb", email: "maya.ellis@example.com" };

const furniture: ProductRecord = {
  id: "prod_chair",
  name: "Oak dining chair",
  category: ProductCategory.furniture,
  inStock: 4,
  allowSellingWhenOutOfStock: false,
  gbpMinor: 1000,
  eurMinor: 1200,
};

const electronics: ProductRecord = {
  id: "prod_headphones",
  name: "Headphones",
  category: ProductCategory.electronics,
  inStock: 2,
  allowSellingWhenOutOfStock: false,
  gbpMinor: 1000,
  eurMinor: null,
};

const welcome: CouponRecord = {
  code: "WELCOME10",
  customerId: customer.id,
  expired: false,
  discountPercentage: 10,
  category: null,
};

describe("priceOrder", () => {
  it("adds 20% UK VAT to an undiscounted line", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.GB,
      currency: OrderCurrency.GBP,
      coupon: null,
      lines: [
        {
          productId: furniture.id,
          productName: furniture.name,
          category: furniture.category,
          quantity: 2,
          unitPriceMinor: 1000,
        },
      ],
    });

    expect(quote).toMatchObject({
      vatRateBasisPoints: 2000,
      subtotalMinor: 2000,
      discountMinor: 0,
      vatMinor: 400,
      totalMinor: 2400,
    });
  });

  it("adds 23% Irish VAT", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.IE,
      currency: OrderCurrency.EUR,
      coupon: null,
      lines: [
        {
          productId: furniture.id,
          productName: furniture.name,
          category: furniture.category,
          quantity: 1,
          unitPriceMinor: 1000,
        },
      ],
    });

    expect(quote.vatMinor).toBe(230);
    expect(quote.totalMinor).toBe(1230);
  });

  it("discounts only the matching category and charges VAT on the discounted amount", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.GB,
      currency: OrderCurrency.GBP,
      coupon: { code: "SOFA20", discountPercentage: 10, category: ProductCategory.furniture },
      lines: [
        {
          productId: furniture.id,
          productName: furniture.name,
          category: ProductCategory.furniture,
          quantity: 1,
          unitPriceMinor: 1000,
        },
        {
          productId: electronics.id,
          productName: electronics.name,
          category: ProductCategory.electronics,
          quantity: 1,
          unitPriceMinor: 1000,
        },
      ],
    });

    expect(quote.lines.map((line) => line.discountMinor)).toEqual([100, 0]);
    expect(quote.lines.map((line) => line.vatMinor)).toEqual([180, 200]);
    expect(quote.totalMinor).toBe(2280);
  });

  it("rounds a half minor unit up", () => {
    const quote = priceOrder({
      deliveryCountry: DeliveryCountry.GB,
      currency: OrderCurrency.GBP,
      coupon: { code: "ODD", discountPercentage: 15, category: null },
      lines: [
        {
          productId: furniture.id,
          productName: furniture.name,
          category: null,
          quantity: 1,
          unitPriceMinor: 10,
        },
      ],
    });

    expect(quote.discountMinor).toBe(2);
    expect(quote.vatMinor).toBe(2);
    expect(quote.totalMinor).toBe(10);
  });
});

describe("validateOrderDraft", () => {
  it("rejects an unknown email", () => {
    const result = validateOrderDraft({
      email: "missing@example.com",
      customer: null,
      currency: OrderCurrency.GBP,
      couponCode: null,
      coupon: null,
      lines: [{ product: furniture, quantity: 1 }],
    });

    expect(result).toEqual({ ok: false, code: "customer_not_found" });
  });

  it("rejects a product with no price in the customer currency", () => {
    const result = validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.GBP,
      couponCode: null,
      coupon: null,
      lines: [{ product: { ...electronics, gbpMinor: null }, quantity: 1 }],
    });

    expect(result).toEqual({ ok: false, code: "product_not_priced", productId: electronics.id });
  });

  it("rejects an expired coupon and a coupon for someone else", () => {
    const expired = validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.GBP,
      couponCode: "TECH15",
      coupon: { ...welcome, code: "TECH15", expired: true },
      lines: [{ product: furniture, quantity: 1 }],
    });
    const foreign = validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.GBP,
      couponCode: "WELCOME10",
      coupon: { ...welcome, customerId: "someone_else" },
      lines: [{ product: furniture, quantity: 1 }],
    });

    expect(expired).toEqual({ ok: false, code: "coupon_expired" });
    expect(foreign).toEqual({ ok: false, code: "coupon_not_found" });
  });

  it("allows a backorder and blocks a sale past stock", () => {
    const backorder = validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.GBP,
      couponCode: null,
      coupon: null,
      lines: [{ product: { ...furniture, inStock: 0, allowSellingWhenOutOfStock: true }, quantity: 2 }],
    });
    const blocked = validateOrderDraft({
      email: customer.email,
      customer,
      currency: OrderCurrency.GBP,
      couponCode: null,
      coupon: null,
      lines: [
        { product: furniture, quantity: 3 },
        { product: furniture, quantity: 2 },
      ],
    });

    expect(backorder.ok).toBe(true);
    expect(blocked).toEqual({ ok: false, code: "insufficient_stock", productId: furniture.id });
  });
});

describe("order payment transitions", () => {
  const createdAt = new Date("2026-12-09T09:00:00.000Z");

  it("opens an unpaid order that expires 10 minutes later", () => {
    const state = createOrderState(createdAt);

    expect(state.orderStatus).toBe("pending");
    expect(state.paymentStatus).toBe("unpaid");
    expect(state.expiresAt.toISOString()).toBe("2026-12-09T09:10:00.000Z");
  });

  it("records a failed attempt and still accepts payment inside the window", () => {
    const created = createOrderState(createdAt);
    const failed = failPayment(created, new Date("2026-12-09T09:04:00.000Z"));
    const paid = failed.ok ? succeedPayment(failed.state, new Date("2026-12-09T09:05:00.000Z")) : failed;

    expect(failed.ok && failed.state.paymentStatus).toBe("failed");
    expect(paid.ok && paid.state).toMatchObject({
      orderStatus: "confirmed",
      paymentStatus: "paid",
    });
  });

  it("expires an unpaid order at 10 minutes and refuses payment after that", () => {
    const created = createOrderState(createdAt);
    const atExpiry = new Date("2026-12-09T09:10:00.000Z");
    const expired = expirePayment(created, atExpiry);
    const paid = succeedPayment(created, atExpiry);

    expect(expired.ok && expired.state.paymentStatus).toBe("expired");
    expect(paid).toEqual({ ok: false, code: "order_not_payable" });
  });

  it("refunds a paid order once", () => {
    const created = createOrderState(createdAt);
    const paid = succeedPayment(created, createdAt);
    const refunded = paid.ok ? refundOrder(paid.state, new Date("2026-12-09T09:20:00.000Z")) : paid;
    const again = refunded.ok ? refundOrder(refunded.state, new Date("2026-12-09T09:21:00.000Z")) : refunded;

    expect(refunded.ok && refunded.state).toMatchObject({
      orderStatus: "refunded",
      paymentStatus: "refunded",
    });
    expect(again).toEqual({ ok: false, code: "order_not_refundable" });
  });
});

import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { getPrisma } from "../src/db.js";
import { expireDueOrders } from "../src/workers/expiry-worker.js";
import { processOutboxEmails } from "../src/workers/outbox-email-worker.js";

const app = createApp();
const prisma = getPrisma();

const CUSTOMER_EMAIL = "maya.ellis@example.com";
const IE_CUSTOMER_EMAIL = "cian.byrne@example.ie";

const ids = {
  dual: "test_prod_dual_currency",
  gbpOnly: "test_prod_gbp_only",
  scarce: "test_prod_scarce_stock",
  refundable: "test_prod_refundable",
  expirable: "test_prod_expirable",
};

describe("orders API integration", () => {
  beforeAll(async () => {
    await ensureCustomers();
    await upsertProduct({
      id: ids.dual,
      name: "Test dual currency",
      inStock: 20,
      gbpMinor: 1000,
      eurMinor: 1100,
      allowSellingWhenOutOfStock: false,
      category: "furniture",
    });
    await upsertProduct({
      id: ids.gbpOnly,
      name: "Test GBP only",
      inStock: 5,
      gbpMinor: 2000,
      eurMinor: null,
      allowSellingWhenOutOfStock: false,
      category: "furniture",
    });
    await upsertProduct({
      id: ids.scarce,
      name: "Test scarce",
      inStock: 1,
      gbpMinor: 500,
      eurMinor: 500,
      allowSellingWhenOutOfStock: false,
      category: null,
    });
    await upsertProduct({
      id: ids.refundable,
      name: "Test refundable",
      inStock: 3,
      gbpMinor: 1500,
      eurMinor: 1500,
      allowSellingWhenOutOfStock: false,
      category: "electronics",
    });
    await upsertProduct({
      id: ids.expirable,
      name: "Test expirable",
      inStock: 4,
      gbpMinor: 800,
      eurMinor: 800,
      allowSellingWhenOutOfStock: false,
      category: "furniture",
    });
  }, 30_000);

  beforeEach(async () => {
    await clearOrdersForProducts(Object.values(ids));
    await prisma.product.update({ where: { id: ids.scarce }, data: { inStock: 1 } });
    await prisma.product.update({ where: { id: ids.refundable }, data: { inStock: 3 } });
    await prisma.product.update({ where: { id: ids.expirable }, data: { inStock: 4 } });
    await prisma.product.update({ where: { id: ids.dual }, data: { inStock: 20 } });
    await prisma.product.update({ where: { id: ids.gbpOnly }, data: { inStock: 5 } });
  });

  afterAll(async () => {
    await clearOrdersForProducts(Object.values(ids));
    await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
    await prisma.$disconnect();
  });

  it("creates an order for a valid email and coupon", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({
        email: CUSTOMER_EMAIL,
        couponCode: "WELCOME10",
        items: [{ productId: ids.dual, quantity: 1 }],
      });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      paymentStatus: "unpaid",
      orderStatus: "pending",
      couponCode: "WELCOME10",
      discountPercentage: 10,
    });
    expect(response.body.expiresAt).toBeTruthy();
    expect(response.body.items).toHaveLength(1);

    const product = await prisma.product.findUniqueOrThrow({ where: { id: ids.dual } });
    expect(product.inStock).toBe(19);
  });

  it("rejects an unknown email and an expired coupon", async () => {
    const unknown = await request(app)
      .post("/api/orders")
      .send({
        email: "missing.customer@example.com",
        items: [{ productId: ids.dual, quantity: 1 }],
      });
    const expired = await request(app)
      .post("/api/orders")
      .send({
        email: CUSTOMER_EMAIL,
        couponCode: "TECH15",
        items: [{ productId: ids.dual, quantity: 1 }],
      });

    expect(unknown.status).toBe(404);
    expect(unknown.body.error).toBe("customer_not_found");
    expect(expired.status).toBe(400);
    expect(expired.body.error).toBe("coupon_expired");
  });

  it("rejects a product with no price in the customer currency", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({
        email: IE_CUSTOMER_EMAIL,
        items: [{ productId: ids.gbpOnly, quantity: 1 }],
      });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      error: "product_not_priced",
      productId: ids.gbpOnly,
    });
  });

  it("protects stock under concurrent orders", async () => {
    const body = {
      email: CUSTOMER_EMAIL,
      items: [{ productId: ids.scarce, quantity: 1 }],
    };

    const [first, second] = await Promise.all([
      request(app).post("/api/orders").send(body),
      request(app).post("/api/orders").send(body),
    ]);

    const statuses = [first.status, second.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const failed = first.status === 409 ? first : second;
    expect(failed.body.error).toBe("insufficient_stock");

    const product = await prisma.product.findUniqueOrThrow({ where: { id: ids.scarce } });
    expect(product.inStock).toBe(0);

    const orders = await prisma.order.count({
      where: { items: { some: { productId: ids.scarce } } },
    });
    expect(orders).toBe(1);
  });

  it("keeps payment paid when the confirmation email simulation fails", async () => {
    const created = await request(app)
      .post("/api/orders")
      .send({
        email: CUSTOMER_EMAIL,
        items: [{ productId: ids.dual, quantity: 1 }],
      });
    expect(created.status).toBe(201);

    const paid = await request(app)
      .post(`/api/orders/${created.body.id}/pay`)
      .send({ outcome: "SUCCESS" });

    expect(paid.status).toBe(200);
    expect(paid.body.paymentStatus).toBe("paid");
    expect(paid.body.orderStatus).toBe("confirmed");
    expect(paid.body.outboxEvents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "order_confirmation_email",
          status: "pending",
        }),
      ]),
    );

    await processOutboxEmails({
      maxAttempts: 1,
      baseBackoffMs: 1_000,
      failureRate: 0,
      forceFail: true,
    });

    const order = await prisma.order.findUniqueOrThrow({
      where: { id: created.body.id },
      include: { outboxEvents: true },
    });

    expect(order.paymentStatus).toBe("paid");
    expect(order.orderStatus).toBe("confirmed");
    expect(order.outboxEvents[0]).toMatchObject({
      status: "failed",
      attempts: 1,
    });
  });

  it("expires unpaid orders, restores stock, and increments abandonedOrdersCount", async () => {
    const customer = await prisma.customer.findUniqueOrThrow({ where: { email: CUSTOMER_EMAIL } });
    const abandonedBefore = customer.abandonedOrdersCount;

    const created = await request(app)
      .post("/api/orders")
      .send({
        email: CUSTOMER_EMAIL,
        items: [{ productId: ids.expirable, quantity: 2 }],
      });
    expect(created.status).toBe(201);

    const reserved = await prisma.product.findUniqueOrThrow({ where: { id: ids.expirable } });
    expect(reserved.inStock).toBe(2);

    await prisma.order.update({
      where: { id: created.body.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });

    await expireDueOrders();

    const order = await prisma.order.findUniqueOrThrow({ where: { id: created.body.id } });
    const product = await prisma.product.findUniqueOrThrow({ where: { id: ids.expirable } });
    const updatedCustomer = await prisma.customer.findUniqueOrThrow({ where: { email: CUSTOMER_EMAIL } });

    expect(order.paymentStatus).toBe("expired");
    expect(order.orderStatus).toBe("pending");
    expect(product.inStock).toBe(4);
    expect(updatedCustomer.abandonedOrdersCount).toBe(abandonedBefore + 1);
  });

  it("refunds a paid order and restores stock", async () => {
    const created = await request(app)
      .post("/api/orders")
      .send({
        email: CUSTOMER_EMAIL,
        items: [{ productId: ids.refundable, quantity: 2 }],
      });
    expect(created.status).toBe(201);

    const paid = await request(app)
      .post(`/api/orders/${created.body.id}/pay`)
      .send({ outcome: "SUCCESS" });
    expect(paid.status).toBe(200);

    const afterPay = await prisma.product.findUniqueOrThrow({ where: { id: ids.refundable } });
    expect(afterPay.inStock).toBe(1);

    const refunded = await request(app).post(`/api/orders/${created.body.id}/refund`);
    expect(refunded.status).toBe(200);
    expect(refunded.body).toMatchObject({
      orderStatus: "refunded",
      paymentStatus: "refunded",
    });

    const product = await prisma.product.findUniqueOrThrow({ where: { id: ids.refundable } });
    expect(product.inStock).toBe(3);

    const again = await request(app).post(`/api/orders/${created.body.id}/refund`);
    expect(again.status).toBe(409);
    expect(again.body.error).toBe("already_refunded");
    expect((await prisma.product.findUniqueOrThrow({ where: { id: ids.refundable } })).inStock).toBe(3);
  });
});

async function ensureCustomers() {
  const maya = await prisma.customer.findUnique({
    where: { email: CUSTOMER_EMAIL },
    include: { discountCoupons: true },
  });
  if (!maya) {
    throw new Error("Seed customers are missing. Run npm run db:seed before the API tests.");
  }

  const hasExpired = maya.discountCoupons.some((coupon) => coupon.code === "TECH15" && coupon.expired);
  const hasWelcome = maya.discountCoupons.some((coupon) => coupon.code === "WELCOME10" && !coupon.expired);
  if (!hasExpired || !hasWelcome) {
    throw new Error("Expected Maya coupons WELCOME10 and expired TECH15 from the seed.");
  }

  const cian = await prisma.customer.findUnique({ where: { email: IE_CUSTOMER_EMAIL } });
  if (!cian) {
    throw new Error("Seed customer cian.byrne@example.ie is missing. Run npm run db:seed.");
  }
}

async function upsertProduct(input: {
  id: string;
  name: string;
  inStock: number;
  gbpMinor: number | null;
  eurMinor: number | null;
  allowSellingWhenOutOfStock: boolean;
  category: "furniture" | "electronics" | null;
}) {
  await prisma.product.upsert({
    where: { id: input.id },
    create: {
      id: input.id,
      name: input.name,
      shortDescription: input.name,
      inStock: input.inStock,
      allowSellingWhenOutOfStock: input.allowSellingWhenOutOfStock,
      category: input.category,
      gbpMinor: input.gbpMinor,
      eurMinor: input.eurMinor,
    },
    update: {
      name: input.name,
      shortDescription: input.name,
      inStock: input.inStock,
      allowSellingWhenOutOfStock: input.allowSellingWhenOutOfStock,
      category: input.category,
      gbpMinor: input.gbpMinor,
      eurMinor: input.eurMinor,
    },
  });
}

async function clearOrdersForProducts(productIds: string[]) {
  const items = await prisma.orderItem.findMany({
    where: { productId: { in: productIds } },
    select: { orderId: true },
  });
  const orderIds = [...new Set(items.map((item) => item.orderId))];
  if (orderIds.length === 0) {
    return;
  }

  await prisma.outboxEvent.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.paymentAttempt.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
}

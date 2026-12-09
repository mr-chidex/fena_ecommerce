import { getPrisma } from "../db.js";
import { createOrderState, priceOrder, validateOrderDraft } from "../domain/index.js";
import type { CouponRecord, DeliveryCountry, OrderCurrency, OrderDraftError, ProductRecord } from "../domain/types.js";
import { ServiceError } from "./errors.js";

const draftStatus: Record<OrderDraftError, number> = {
  customer_not_found: 404,
  empty_order: 400,
  invalid_quantity: 400,
  product_not_priced: 400,
  coupon_not_found: 400,
  coupon_expired: 400,
  insufficient_stock: 409,
};

const orderDetail = {
  customer: { select: { id: true, name: true, email: true } },
  items: true,
  paymentAttempts: { orderBy: { createdAt: "asc" as const } },
  outboxEvents: true,
};

type OrderItemRow = {
  productId: string;
  quantity: number;
};

type StoredOrder = {
  id: string;
  customerId: string;
  orderStatus: string;
  paymentStatus: string;
  expiresAt: Date;
  totalMinor: number;
  items: OrderItemRow[];
};

export function listOrders() {
  return getPrisma().order.findMany({
    orderBy: { createdAt: "desc" },
    include: orderDetail,
  });
}

export async function getOrder(id: string) {
  const order = await getPrisma().order.findUnique({ where: { id }, include: orderDetail });
  if (!order) {
    throw new ServiceError(404, "order_not_found");
  }
  return order;
}

export async function createOrder(input: { email: string; couponCode?: string | null; items: { productId: string; quantity: number }[] }) {
  const prisma = getPrisma();
  const customer = await prisma.customer.findUnique({
    where: { email: input.email },
    include: { discountCoupons: true },
  });
  const productIds = [...new Set(input.items.map((item) => item.productId))];
  const products = await prisma.product.findMany({ where: { id: { in: productIds } } });

  if (products.length !== productIds.length) {
    const found = new Set(products.map((product) => product.id));
    const missing = productIds.find((id) => !found.has(id));
    throw new ServiceError(404, "product_not_found", missing ? { productId: missing } : undefined);
  }

  const productsById = new Map(products.map((product) => [product.id, product]));
  const lines = input.items.map((item) => ({
    product: toProductRecord(productsById.get(item.productId)!),
    quantity: item.quantity,
  }));
  const couponCode = input.couponCode?.trim() || null;
  const coupon = couponCode ? customer?.discountCoupons.find((entry) => entry.code === couponCode) ?? null : null;
  const draft = validateOrderDraft({
    email: input.email,
    customer: customer ? { id: customer.id, email: customer.email } : null,
    currency: (customer?.orderCurrency ?? "GBP") as OrderCurrency,
    couponCode,
    coupon: coupon ? toCouponRecord(coupon) : null,
    lines,
  });

  if (!draft.ok) {
    throw new ServiceError(draftStatus[draft.code], draft.code, draft.productId ? { productId: draft.productId } : undefined);
  }

  if (!customer) {
    throw new ServiceError(404, "customer_not_found");
  }

  const quote = priceOrder({
    deliveryCountry: customer.deliveryCountry as DeliveryCountry,
    currency: customer.orderCurrency as OrderCurrency,
    coupon: draft.coupon,
    lines: draft.lines,
  });
  const quantities = new Map<string, number>();
  for (const line of draft.lines) {
    quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity);
  }

  const createdAt = new Date();
  const state = createOrderState(createdAt);

  return prisma.$transaction(async (tx) => {
    for (const [productId, quantity] of quantities) {
      const reserved = await tx.product.updateMany({
        where: {
          id: productId,
          OR: [{ inStock: { gte: quantity } }, { allowSellingWhenOutOfStock: true }],
        },
        data: { inStock: { decrement: quantity } },
      });
      if (reserved.count !== 1) {
        throw new ServiceError(409, "insufficient_stock", { productId });
      }
    }

    return tx.order.create({
      data: {
        customerId: customer.id,
        orderStatus: state.orderStatus,
        paymentStatus: state.paymentStatus,
        deliveryCountry: customer.deliveryCountry,
        currency: customer.orderCurrency,
        vatRateBasisPoints: quote.vatRateBasisPoints,
        couponCode: quote.couponCode,
        discountPercentage: quote.discountPercentage,
        discountCategory: quote.discountCategory,
        subtotalMinor: quote.subtotalMinor,
        discountMinor: quote.discountMinor,
        vatMinor: quote.vatMinor,
        totalMinor: quote.totalMinor,
        expiresAt: state.expiresAt,
        createdAt,
        items: {
          create: quote.lines.map((line) => ({
            productId: line.productId,
            productName: line.productName,
            category: line.category,
            quantity: line.quantity,
            unitPriceMinor: line.unitPriceMinor,
            lineSubtotalMinor: line.lineSubtotalMinor,
            discountMinor: line.discountMinor,
            vatMinor: line.vatMinor,
            lineTotalMinor: line.lineTotalMinor,
          })),
        },
      },
      include: orderDetail,
    });
  });
}

export async function payOrder(id: string, outcome: "SUCCESS" | "FAILURE") {
  const prisma = getPrisma();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true, customer: true } });
    if (!order) {
      throw new ServiceError(404, "order_not_found");
    }

    assertPayable(order, now);

    const claimed = await tx.order.updateMany({
      where: {
        id,
        orderStatus: "pending",
        paymentStatus: { in: ["unpaid", "failed"] },
        expiresAt: { gt: now },
      },
      data:
        outcome === "SUCCESS"
          ? { orderStatus: "confirmed", paymentStatus: "paid", paidAt: now }
          : { paymentStatus: "failed" },
    });

    if (claimed.count !== 1) {
      throw new ServiceError(409, "order_not_payable");
    }

    await tx.paymentAttempt.create({
      data: {
        orderId: id,
        outcome: outcome === "SUCCESS" ? "succeeded" : "failed",
        amountMinor: order.totalMinor,
      },
    });

    if (outcome === "SUCCESS") {
      await tx.customer.update({
        where: { id: order.customerId },
        data: { completedOrdersCount: { increment: 1 } },
      });
      await tx.outboxEvent.create({
        data: {
          orderId: id,
          type: "order_confirmation_email",
          payload: confirmationPayload(order),
        },
      });
    }

    return tx.order.findUniqueOrThrow({ where: { id }, include: orderDetail });
  });
}

export async function refundOrder(id: string) {
  const prisma = getPrisma();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) {
      throw new ServiceError(404, "order_not_found");
    }

    if (order.orderStatus === "refunded" || order.paymentStatus === "refunded") {
      throw new ServiceError(409, "already_refunded");
    }

    const claimed = await tx.order.updateMany({
      where: { id, orderStatus: "confirmed", paymentStatus: "paid" },
      data: { orderStatus: "refunded", paymentStatus: "refunded", refundedAt: now },
    });

    if (claimed.count !== 1) {
      const current = await tx.order.findUnique({ where: { id } });
      if (current?.orderStatus === "refunded" || current?.paymentStatus === "refunded") {
        throw new ServiceError(409, "already_refunded");
      }
      throw new ServiceError(409, "order_not_refundable");
    }

    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { inStock: { increment: item.quantity } },
      });
    }

    return tx.order.findUniqueOrThrow({ where: { id }, include: orderDetail });
  });
}

function assertPayable(order: StoredOrder, now: Date) {
  if (order.paymentStatus === "paid" || order.paymentStatus === "refunded" || order.orderStatus === "refunded" || order.orderStatus === "confirmed") {
    throw new ServiceError(409, "order_not_payable");
  }

  if (order.paymentStatus === "expired" || now.getTime() >= order.expiresAt.getTime()) {
    throw new ServiceError(409, "payment_expired");
  }
}

function confirmationPayload(order: StoredOrder & { customer: { email: string }; currency: string; deliveryCountry: string; couponCode: string | null; subtotalMinor: number; discountMinor: number; vatMinor: number }) {
  return {
    orderId: order.id,
    email: order.customer.email,
    currency: order.currency,
    deliveryCountry: order.deliveryCountry,
    couponCode: order.couponCode,
    items: order.items,
    subtotalMinor: order.subtotalMinor,
    discountMinor: order.discountMinor,
    vatMinor: order.vatMinor,
    totalMinor: order.totalMinor,
  };
}

function toProductRecord(product: {
  id: string;
  name: string;
  category: ProductRecord["category"];
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  gbpMinor: number | null;
  eurMinor: number | null;
}): ProductRecord {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    inStock: product.inStock,
    allowSellingWhenOutOfStock: product.allowSellingWhenOutOfStock,
    gbpMinor: product.gbpMinor,
    eurMinor: product.eurMinor,
  };
}

function toCouponRecord(coupon: {
  code: string;
  customerId: string;
  expired: boolean;
  discountPercentage: number;
  category: CouponRecord["category"];
}): CouponRecord {
  return {
    code: coupon.code,
    customerId: coupon.customerId,
    expired: coupon.expired,
    discountPercentage: coupon.discountPercentage,
    category: coupon.category,
  };
}

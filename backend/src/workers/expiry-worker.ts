import { getPrisma } from "../db.js";
import { createIntervalWorker, type IntervalWorker } from "./interval-worker.js";

const BATCH_SIZE = 25;

export function createExpiryWorker(intervalMs: number): IntervalWorker {
  return createIntervalWorker({
    name: "ExpiryWorker",
    intervalMs,
    tick: expireDueOrders,
  });
}

export async function expireDueOrders(now = new Date()) {
  const prisma = getPrisma();
  const due = await prisma.order.findMany({
    where: {
      orderStatus: "pending",
      paymentStatus: { in: ["unpaid", "failed"] },
      expiresAt: { lte: now },
    },
    select: { id: true },
    take: BATCH_SIZE,
    orderBy: { expiresAt: "asc" },
  });

  for (const order of due) {
    await expireOne(order.id, now);
  }
}

async function expireOne(orderId: string, now: Date) {
  const prisma = getPrisma();

  await prisma.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({
      where: {
        id: orderId,
        orderStatus: "pending",
        paymentStatus: { in: ["unpaid", "failed"] },
        expiresAt: { lte: now },
      },
      data: { paymentStatus: "expired" },
    });

    if (claimed.count !== 1) {
      return;
    }

    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true },
    });

    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { inStock: { increment: item.quantity } },
      });
    }

    await tx.customer.update({
      where: { id: order.customerId },
      data: { abandonedOrdersCount: { increment: 1 } },
    });
  });
}

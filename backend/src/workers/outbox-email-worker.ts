import { getPrisma } from "../db.js";
import { env } from "../env.js";
import { createIntervalWorker, type IntervalWorker } from "./interval-worker.js";

const BATCH_SIZE = 25;

export type OutboxEmailWorkerOptions = {
  intervalMs: number;
  maxAttempts: number;
  baseBackoffMs: number;
  failureRate: number;
  forceFail: boolean;
};

export function createOutboxEmailWorker(options: OutboxEmailWorkerOptions): IntervalWorker {
  return createIntervalWorker({
    name: "OutboxEmailWorker",
    intervalMs: options.intervalMs,
    tick: () => processOutboxEmails(options),
  });
}

export function nextRetryAt(attempts: number, baseBackoffMs: number, now = new Date()) {
  const delayMs = baseBackoffMs * 2 ** Math.max(attempts - 1, 0);
  return new Date(now.getTime() + delayMs);
}

export function shouldSimulateEmailFailure(options: {
  failureRate: number;
  forceFail: boolean;
  random?: () => number;
}) {
  if (options.forceFail) {
    return true;
  }

  const rate = Math.min(Math.max(options.failureRate, 0), 1);
  if (rate <= 0) {
    return false;
  }

  return (options.random ?? Math.random)() < rate;
}

export async function processOutboxEmails(
  options: Pick<OutboxEmailWorkerOptions, "maxAttempts" | "baseBackoffMs" | "failureRate" | "forceFail">,
  now = new Date(),
) {
  const prisma = getPrisma();
  const due = await prisma.outboxEvent.findMany({
    where: {
      type: "order_confirmation_email",
      status: "pending",
      availableAt: { lte: now },
    },
    select: { id: true },
    take: BATCH_SIZE,
    orderBy: { availableAt: "asc" },
  });

  for (const event of due) {
    await processOne(event.id, options, now);
  }
}

async function processOne(
  eventId: string,
  options: Pick<OutboxEmailWorkerOptions, "maxAttempts" | "baseBackoffMs" | "failureRate" | "forceFail">,
  now: Date,
) {
  const prisma = getPrisma();

  const claimed = await prisma.outboxEvent.updateMany({
    where: {
      id: eventId,
      status: "pending",
      availableAt: { lte: now },
    },
    data: { status: "processing" },
  });

  if (claimed.count !== 1) {
    return;
  }

  const event = await prisma.outboxEvent.findUniqueOrThrow({ where: { id: eventId } });
  const attempt = event.attempts + 1;

  try {
    if (shouldSimulateEmailFailure(options)) {
      throw new Error("simulated_email_failure");
    }

    await deliverConfirmation(event.payload);
    await prisma.outboxEvent.update({
      where: { id: eventId },
      data: {
        status: "sent",
        attempts: attempt,
        lastError: null,
        processedAt: now,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "email_delivery_failed";
    const deadLetter = attempt >= options.maxAttempts;

    await prisma.outboxEvent.update({
      where: { id: eventId },
      data: deadLetter
        ? {
            status: "failed",
            attempts: attempt,
            lastError: message,
            processedAt: now,
          }
        : {
            status: "pending",
            attempts: attempt,
            lastError: message,
            availableAt: nextRetryAt(attempt, options.baseBackoffMs, now),
          },
    });
  }
}

async function deliverConfirmation(payload: unknown) {
  if (!env.OUTBOX_EMAIL_ENABLED) {
    return;
  }

  console.log("[OutboxEmailWorker] confirmation email", payload);
}

import { env } from "../env.js";
import { createExpiryWorker } from "./expiry-worker.js";
import type { IntervalWorker } from "./interval-worker.js";
import { createOutboxEmailWorker } from "./outbox-email-worker.js";

export function createWorkers(): IntervalWorker[] {
  return [
    createExpiryWorker(env.EXPIRY_WORKER_INTERVAL_MS),
    createOutboxEmailWorker({
      intervalMs: env.OUTBOX_WORKER_INTERVAL_MS,
      maxAttempts: env.OUTBOX_MAX_ATTEMPTS,
      baseBackoffMs: env.OUTBOX_BASE_BACKOFF_MS,
      failureRate: env.OUTBOX_EMAIL_FAILURE_RATE,
      forceFail: env.OUTBOX_EMAIL_FORCE_FAIL,
    }),
  ];
}

export { createExpiryWorker, expireDueOrders } from "./expiry-worker.js";
export { createIntervalWorker } from "./interval-worker.js";
export {
  createOutboxEmailWorker,
  nextRetryAt,
  processOutboxEmails,
  shouldSimulateEmailFailure,
} from "./outbox-email-worker.js";

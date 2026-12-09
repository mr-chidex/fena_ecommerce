import { describe, expect, it } from "vitest";
import { nextRetryAt, shouldSimulateEmailFailure } from "../src/workers/outbox-email-worker.js";

describe("OutboxEmailWorker helpers", () => {
  it("backs off exponentially from availableAt", () => {
    const now = new Date("2026-12-09T12:00:00.000Z");

    expect(nextRetryAt(1, 5_000, now).toISOString()).toBe("2026-12-09T12:00:05.000Z");
    expect(nextRetryAt(2, 5_000, now).toISOString()).toBe("2026-12-09T12:00:10.000Z");
    expect(nextRetryAt(3, 5_000, now).toISOString()).toBe("2026-12-09T12:00:20.000Z");
  });

  it("honours the force-fail toggle and failure rate", () => {
    expect(shouldSimulateEmailFailure({ failureRate: 0, forceFail: true })).toBe(true);
    expect(shouldSimulateEmailFailure({ failureRate: 0, forceFail: false })).toBe(false);
    expect(shouldSimulateEmailFailure({ failureRate: 1, forceFail: false, random: () => 0.4 })).toBe(true);
    expect(shouldSimulateEmailFailure({ failureRate: 0.2, forceFail: false, random: () => 0.5 })).toBe(false);
  });
});

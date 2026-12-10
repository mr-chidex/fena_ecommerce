import { env } from "./env.js";

type RuntimeSettings = {
  emailForceFail: boolean;
  emailFailureRate: number;
};

const settings: RuntimeSettings = {
  emailForceFail: env.OUTBOX_EMAIL_FORCE_FAIL,
  emailFailureRate: env.OUTBOX_EMAIL_FAILURE_RATE,
};

export function getRuntimeSettings(): RuntimeSettings {
  return { ...settings };
}

export function updateRuntimeSettings(patch: Partial<RuntimeSettings>): RuntimeSettings {
  if (typeof patch.emailForceFail === "boolean") {
    settings.emailForceFail = patch.emailForceFail;
  }

  if (typeof patch.emailFailureRate === "number") {
    settings.emailFailureRate = Math.min(Math.max(patch.emailFailureRate, 0), 1);
  }

  return getRuntimeSettings();
}

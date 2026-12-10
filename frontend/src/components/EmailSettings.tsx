import { useState } from "react";
import { mutate } from "swr";
import { patchSettings, useSettings } from "../hooks/useSettings";
import { getApiUrl } from "../lib/api";
import { useSession } from "../stores/session";

export function EmailSettings() {
  useSettings();
  const emailForceFail = useSession((state) => state.emailForceFail);
  const emailFailureRate = useSession((state) => state.emailFailureRate);
  const setEmailForceFail = useSession((state) => state.setEmailForceFail);
  const setEmailFailureRate = useSession((state) => state.setEmailFailureRate);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save(next: { emailForceFail?: boolean; emailFailureRate?: number }) {
    setBusy(true);
    setMessage(null);
    try {
      if (typeof next.emailForceFail === "boolean") {
        setEmailForceFail(next.emailForceFail);
      }
      if (typeof next.emailFailureRate === "number") {
        setEmailFailureRate(next.emailFailureRate);
      }
      const saved = await patchSettings(next);
      setEmailForceFail(saved.emailForceFail);
      setEmailFailureRate(saved.emailFailureRate);
      await mutate(`${getApiUrl()}/api/settings`);
      setMessage("Email simulation settings saved.");
    } catch {
      setMessage("Could not update settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Email simulation</h2>
        <p className="mt-1 text-sm text-slate-600">
          Controls the outbox worker. Payment stays paid even when delivery fails.
        </p>
      </div>

      <label className="flex items-center gap-3 text-sm text-slate-800">
        <input
          type="checkbox"
          checked={emailForceFail}
          disabled={busy}
          onChange={(event) => void save({ emailForceFail: event.target.checked })}
        />
        Force confirmation email failure
      </label>

      <label className="block text-sm">
        <span className="font-medium text-slate-700">
          Failure rate ({Math.round(emailFailureRate * 100)}%)
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(emailFailureRate * 100)}
          disabled={busy || emailForceFail}
          onChange={(event) => setEmailFailureRate(Number(event.target.value) / 100)}
          onMouseUp={(event) =>
            void save({ emailFailureRate: Number((event.target as HTMLInputElement).value) / 100 })
          }
          onTouchEnd={(event) =>
            void save({ emailFailureRate: Number((event.target as HTMLInputElement).value) / 100 })
          }
          className="mt-2 w-full"
        />
      </label>

      {message ? <p className="text-sm text-slate-600">{message}</p> : null}
    </section>
  );
}

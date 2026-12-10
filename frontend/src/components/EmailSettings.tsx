import { useState } from "react";
import { mutate } from "swr";
import { patchSettings, useSettings } from "../hooks/useSettings";
import { getApiUrl } from "../lib/api";
import { useSession } from "../stores/session";
import { FieldLabel, Panel, SectionTitle } from "./ui";

export const EmailSettings = () => {
  useSettings();
  const emailForceFail = useSession((state) => state.emailForceFail);
  const emailFailureRate = useSession((state) => state.emailFailureRate);
  const setEmailForceFail = useSession((state) => state.setEmailForceFail);
  const setEmailFailureRate = useSession((state) => state.setEmailFailureRate);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const save = async (next: { emailForceFail?: boolean; emailFailureRate?: number }) => {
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
  };

  return (
    <Panel>
      <SectionTitle
        title="Email simulation"
        description="Drive the outbox worker. Payment stays paid even when delivery fails."
      />

      <label className="flex items-center gap-3 rounded-2xl bg-wash/80 px-4 py-3 text-sm text-ink">
        <input
          type="checkbox"
          className="size-4 accent-accent"
          checked={emailForceFail}
          disabled={busy}
          onChange={(event) => void save({ emailForceFail: event.target.checked })}
        />
        Force confirmation email failure
      </label>

      <label className="mt-3 block space-y-2">
        <FieldLabel>Failure rate ({Math.round(emailFailureRate * 100)}%)</FieldLabel>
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
          className="w-full accent-accent disabled:opacity-40"
        />
      </label>

      {message ? <p className="mt-3 text-sm text-muted">{message}</p> : null}
    </Panel>
  );
};

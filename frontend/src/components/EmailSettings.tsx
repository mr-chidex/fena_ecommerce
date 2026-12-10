import { useState } from "react";
import { mutate } from "swr";
import { patchSettings, useSettings } from "../hooks/useSettings";
import { getApiUrl } from "../lib/api";
import { useSession } from "../stores/session";
import { FieldLabel, Panel, SectionTitle, Skeleton } from "./ui";

export const EmailSettings = () => {
  const { isLoading, data } = useSettings();
  const emailForceFail = useSession((state) => state.emailForceFail);
  const emailFailureRate = useSession((state) => state.emailFailureRate);
  const setEmailForceFail = useSession((state) => state.setEmailForceFail);
  const setEmailFailureRate = useSession((state) => state.setEmailFailureRate);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const showSkeleton = isLoading && !data;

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
      setMessage("Saved.");
    } catch {
      setMessage("Could not update settings.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <SectionTitle
        title="Email test controls"
        description="Optional. Force failures or set a failure rate for the confirmation outbox worker."
      />

      {showSkeleton ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading email settings">
          <div className="flex items-center gap-3 rounded-lg border border-line bg-wash/60 px-3.5 py-2.5">
            <Skeleton className="size-4 rounded" />
            <Skeleton className="h-3.5 w-52" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
        </div>
      ) : (
        <>
          <label className="flex items-center gap-3 rounded-lg border border-line bg-wash/60 px-3.5 py-2.5 text-sm text-ink">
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
                void save({
                  emailFailureRate: Number((event.target as HTMLInputElement).value) / 100,
                })
              }
              onTouchEnd={(event) =>
                void save({
                  emailFailureRate: Number((event.target as HTMLInputElement).value) / 100,
                })
              }
              className="w-full accent-accent disabled:opacity-40"
            />
          </label>

          {message ? <p className="mt-2 text-sm text-muted">{message}</p> : null}
        </>
      )}
    </Panel>
  );
};

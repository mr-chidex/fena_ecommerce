import { useEffect } from "react";
import useSWR from "swr";
import { fetchJson, getApiUrl, sendJson } from "../lib/api";
import { useSession } from "../stores/session";
import type { RuntimeSettings } from "../types";

export function useSettings() {
  const apiUrl = getApiUrl();
  const setEmailForceFail = useSession((state) => state.setEmailForceFail);
  const setEmailFailureRate = useSession((state) => state.setEmailFailureRate);
  const result = useSWR<RuntimeSettings>(`${apiUrl}/api/settings`, fetchJson);

  useEffect(() => {
    if (!result.data) {
      return;
    }
    setEmailForceFail(result.data.emailForceFail);
    setEmailFailureRate(result.data.emailFailureRate);
  }, [result.data, setEmailForceFail, setEmailFailureRate]);

  return result;
}

export async function patchSettings(patch: Partial<RuntimeSettings>) {
  return sendJson<RuntimeSettings>(`${getApiUrl()}/api/settings`, "PATCH", patch);
}

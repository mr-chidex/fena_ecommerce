import type { ApiErrorBody } from "../types";
import { useApiConfig } from "../stores/api-config";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody,
  ) {
    super(body.error);
  }
}

export function getApiUrl() {
  return useApiConfig.getState().apiUrl;
}

export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  return readJson<T>(response);
}

export async function sendJson<T>(url: string, method: "POST" | "PATCH", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return readJson<T>(response);
}

async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    throw new ApiError(response.status, (data as ApiErrorBody) ?? { error: "request_failed" });
  }

  return data as T;
}

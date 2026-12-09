import useSWR from "swr";
import { fetchJson } from "./lib/api";
import { useApiConfig } from "./stores/api-config";

type HealthResponse = {
  ok: boolean;
};

export function App() {
  const apiUrl = useApiConfig((state) => state.apiUrl);
  const { data, error, isLoading } = useSWR<HealthResponse>(`${apiUrl}/health`, fetchJson);

  const status = isLoading
    ? "Checking the backend…"
    : error
      ? "The backend is not responding."
      : data?.ok
        ? "Backend is reachable."
        : "The backend is not responding.";

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-10">
      <p className="text-sm font-medium text-slate-500">Fena</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Orders</h1>
      <p className="mt-3 text-slate-600">
        Local storefront and API scaffold. This page checks that the backend is reachable.
      </p>
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-medium text-slate-500">API</h2>
        <p className="mt-2 break-all font-mono text-sm text-slate-800">{apiUrl}</p>
        <p className="mt-4 text-sm text-slate-700">{status}</p>
      </section>
    </main>
  );
}

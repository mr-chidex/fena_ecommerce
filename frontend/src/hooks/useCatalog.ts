import useSWR from "swr";
import { fetchJson, getApiUrl } from "../lib/api";
import type { Customer, Product } from "../types";

export function useCustomers() {
  const apiUrl = getApiUrl();
  return useSWR<Customer[]>(`${apiUrl}/api/customers`, fetchJson, {
    refreshInterval: 15_000,
  });
}

export function useProducts() {
  const apiUrl = getApiUrl();
  return useSWR<Product[]>(`${apiUrl}/api/products`, fetchJson, {
    refreshInterval: 10_000,
  });
}

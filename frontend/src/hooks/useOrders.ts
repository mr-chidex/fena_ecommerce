import useSWR from "swr";
import { fetchJson, getApiUrl } from "../lib/api";
import type { Order } from "../types";

export function useOrders() {
  const apiUrl = getApiUrl();
  return useSWR<Order[]>(`${apiUrl}/api/orders`, fetchJson, {
    refreshInterval: 5_000,
  });
}

export function useOrder(orderId: string | null) {
  const apiUrl = getApiUrl();
  return useSWR<Order>(orderId ? `${apiUrl}/api/orders/${orderId}` : null, fetchJson, {
    refreshInterval: (latest) => {
      if (!latest) {
        return 3_000;
      }
      const open =
        latest.orderStatus === "pending" &&
        (latest.paymentStatus === "unpaid" || latest.paymentStatus === "failed");
      const outboxPending = latest.outboxEvents.some(
        (event) => event.status === "pending" || event.status === "processing",
      );
      return open || outboxPending ? 2_000 : 8_000;
    },
  });
}

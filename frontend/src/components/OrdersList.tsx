import { formatMinor } from "../lib/money";
import { useSession } from "../stores/session";
import type { Order } from "../types";
import { Panel, SectionTitle, StatusPill } from "./ui";

type Props = {
  orders: Order[];
  isLoading: boolean;
};

export const OrdersList = ({ orders, isLoading }: Props) => {
  const selectedOrderId = useSession((state) => state.selectedOrderId);
  const selectOrder = useSession((state) => state.selectOrder);

  return (
    <Panel>
      <SectionTitle
        title="Orders"
        description="Newest first. Open one to pay, refund, or inspect the outbox."
      />

      {isLoading ? <p className="text-sm text-muted">Loading orders…</p> : null}
      {!isLoading && orders.length === 0 ? (
        <p className="rounded-2xl bg-wash px-4 py-3 text-sm text-muted">No orders yet.</p>
      ) : null}

      <ul className="space-y-2">
        {orders.map((order) => {
          const selected = order.id === selectedOrderId;
          return (
            <li key={order.id}>
              <button
                type="button"
                onClick={() => selectOrder(order.id)}
                className={`w-full rounded-2xl border px-4 py-3.5 text-left transition duration-200 ${
                  selected
                    ? "border-accent bg-accent-soft/60 shadow-sm"
                    : "border-line bg-wash/40 hover:-translate-y-0.5 hover:border-ink/20 hover:bg-surface"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold tracking-tight text-ink">{order.customer.name}</p>
                    <p className="mt-1 text-xs text-muted">{order.id.slice(0, 10)}…</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-ink">
                    {formatMinor(order.totalMinor, order.currency)}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusPill>{order.orderStatus}</StatusPill>
                  <StatusPill tone={paymentTone(order.paymentStatus)}>
                    payment {order.paymentStatus}
                  </StatusPill>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
};

const paymentTone = (status: Order["paymentStatus"]) => {
  if (status === "paid") return "good" as const;
  if (status === "failed" || status === "expired") return "bad" as const;
  if (status === "refunded") return "warn" as const;
  return "neutral" as const;
};

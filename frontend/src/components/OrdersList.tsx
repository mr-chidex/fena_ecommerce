import { formatMinor } from "../lib/money";
import { useSession } from "../stores/session";
import type { Customer, Order } from "../types";
import { EmptyNote, Panel, SectionTitle, Skeleton, StatusPill } from "./ui";

type Props = {
  customer: Customer | null;
  orders: Order[];
  isLoading: boolean;
};

export const OrdersList = ({ customer, orders, isLoading }: Props) => {
  const selectedOrderId = useSession((state) => state.selectedOrderId);
  const selectOrder = useSession((state) => state.selectOrder);

  return (
    <Panel>
      <SectionTitle
        title="Orders"
        description={
          customer
            ? `Orders for ${customer.name}. Select one to pay, refund, or inspect the outbox.`
            : "Select a customer to see and act on their orders."
        }
      />

      {!customer ? (
        <EmptyNote>Choose a customer in step 1 to unlock this panel.</EmptyNote>
      ) : isLoading ? (
        <ul className="space-y-1.5" aria-busy="true" aria-label="Loading orders">
          {Array.from({ length: 3 }, (_, index) => (
            <OrderRowSkeleton key={index} />
          ))}
        </ul>
      ) : orders.length === 0 ? (
        <EmptyNote>No orders for this customer yet — create one on the left.</EmptyNote>
      ) : (
        <ul className="space-y-1.5">
          {orders.map((order) => {
            const selected = order.id === selectedOrderId;
            return (
              <li key={order.id}>
                <button
                  type="button"
                  onClick={() => selectOrder(order.id)}
                  className={`w-full rounded-lg border px-3.5 py-3 text-left transition ${
                    selected
                      ? "border-accent bg-accent-soft/50"
                      : "border-line bg-wash/30 hover:border-ink/20 hover:bg-surface"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold tracking-tight text-ink">
                        {order.id.slice(0, 10)}…
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                      {formatMinor(order.totalMinor, order.currency)}
                    </p>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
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
      )}
    </Panel>
  );
};

const OrderRowSkeleton = () => (
  <li className="rounded-lg border border-line bg-wash/30 px-3.5 py-3">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1.5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
      <Skeleton className="h-4 w-14" />
    </div>
    <div className="mt-2.5 flex gap-1.5">
      <Skeleton className="h-5 w-16 rounded-md" />
      <Skeleton className="h-5 w-24 rounded-md" />
    </div>
  </li>
);

const paymentTone = (status: Order["paymentStatus"]) => {
  if (status === "paid") return "good" as const;
  if (status === "failed" || status === "expired") return "bad" as const;
  if (status === "refunded") return "warn" as const;
  return "neutral" as const;
};

import { formatMinor } from "../lib/money";
import { useSession } from "../stores/session";
import type { Order } from "../types";

type Props = {
  orders: Order[];
  isLoading: boolean;
};

export function OrdersList({ orders, isLoading }: Props) {
  const selectedOrderId = useSession((state) => state.selectedOrderId);
  const selectOrder = useSession((state) => state.selectOrder);

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Orders</h2>
        <p className="mt-1 text-sm text-slate-600">Newest first. Select one for payment and refund actions.</p>
      </div>

      {isLoading ? <p className="text-sm text-slate-500">Loading orders…</p> : null}
      {!isLoading && orders.length === 0 ? (
        <p className="text-sm text-slate-500">No orders yet.</p>
      ) : null}

      <ul className="space-y-2">
        {orders.map((order) => {
          const selected = order.id === selectedOrderId;
          return (
            <li key={order.id}>
              <button
                type="button"
                onClick={() => selectOrder(order.id)}
                className={`w-full rounded-lg border px-4 py-3 text-left transition ${
                  selected
                    ? "border-slate-900 bg-slate-50"
                    : "border-slate-200 bg-white hover:border-slate-400"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900">{order.customer.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{order.id.slice(0, 10)}…</p>
                  </div>
                  <p className="text-sm font-medium tabular-nums text-slate-900">
                    {formatMinor(order.totalMinor, order.currency)}
                  </p>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {order.orderStatus} · payment {order.paymentStatus}
                </p>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

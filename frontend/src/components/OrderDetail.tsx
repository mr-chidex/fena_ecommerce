import { useState } from "react";
import { mutate } from "swr";
import { useOrder } from "../hooks/useOrders";
import { useNow } from "../hooks/useNow";
import { ApiError, getApiUrl, sendJson } from "../lib/api";
import { formatMinor } from "../lib/money";
import { formatCountdown } from "../lib/time";
import type { Order } from "../types";

type Props = {
  orderId: string | null;
};

export function OrderDetail({ orderId }: Props) {
  const { data: order, error, isLoading, mutate: mutateOrder } = useOrder(orderId);
  const now = useNow();
  const [busy, setBusy] = useState<"pay-success" | "pay-failure" | "refund" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!orderId) {
    return (
      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
        Select an order to view payment, refund, expiry, and email outbox status.
      </section>
    );
  }

  if (isLoading && !order) {
    return <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Loading order…</section>;
  }

  if (error || !order) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-rose-700">
        Could not load this order.
      </section>
    );
  }

  const current = order;
  const awaitingPayment =
    current.orderStatus === "pending" &&
    (current.paymentStatus === "unpaid" || current.paymentStatus === "failed");
  const canRefund = current.orderStatus === "confirmed" && current.paymentStatus === "paid";
  const countdown = awaitingPayment ? formatCountdown(current.expiresAt, now) : null;

  async function pay(outcome: "SUCCESS" | "FAILURE") {
    setBusy(outcome === "SUCCESS" ? "pay-success" : "pay-failure");
    setMessage(null);
    try {
      const updated = await sendJson<Order>(`${getApiUrl()}/api/orders/${current.id}/pay`, "POST", {
        outcome,
      });
      await Promise.all([mutateOrder(updated, false), mutate(`${getApiUrl()}/api/orders`), mutate(`${getApiUrl()}/api/customers`)]);
      setMessage(outcome === "SUCCESS" ? "Payment succeeded." : "Payment failed. Order stays open until expiry.");
    } catch (err) {
      setMessage(err instanceof ApiError ? err.body.error : "Payment request failed.");
    } finally {
      setBusy(null);
    }
  }

  async function refund() {
    setBusy("refund");
    setMessage(null);
    try {
      const updated = await sendJson<Order>(`${getApiUrl()}/api/orders/${current.id}/refund`, "POST");
      await Promise.all([
        mutateOrder(updated, false),
        mutate(`${getApiUrl()}/api/orders`),
        mutate(`${getApiUrl()}/api/products`),
      ]);
      setMessage("Full refund processed.");
    } catch (err) {
      setMessage(err instanceof ApiError ? err.body.error : "Refund request failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Order detail</h2>
        <p className="mt-1 break-all text-sm text-slate-500">{current.id}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <Item label="Customer" value={current.customer.name} />
        <Item label="Email" value={current.customer.email} />
        <Item label="Order status" value={current.orderStatus} />
        <Item label="Payment status" value={current.paymentStatus} />
        <Item label="Country" value={current.deliveryCountry} />
        <Item label="Currency" value={current.currency} />
        <Item label="Subtotal" value={formatMinor(current.subtotalMinor, current.currency)} />
        <Item label="Discount" value={formatMinor(current.discountMinor, current.currency)} />
        <Item label="VAT" value={formatMinor(current.vatMinor, current.currency)} />
        <Item label="Total" value={formatMinor(current.totalMinor, current.currency)} />
      </dl>

      {countdown ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Payment window: <span className="font-semibold tabular-nums">{countdown}</span>
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!awaitingPayment || busy !== null}
          onClick={() => void pay("SUCCESS")}
          className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
        >
          {busy === "pay-success" ? "Paying…" : "Simulate success"}
        </button>
        <button
          type="button"
          disabled={!awaitingPayment || busy !== null}
          onClick={() => void pay("FAILURE")}
          className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
        >
          {busy === "pay-failure" ? "Sending…" : "Simulate failure"}
        </button>
        <button
          type="button"
          disabled={!canRefund || busy !== null}
          onClick={() => void refund()}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 disabled:opacity-40"
        >
          {busy === "refund" ? "Refunding…" : "Full refund"}
        </button>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Items</h3>
        <ul className="mt-2 space-y-1 text-sm text-slate-700">
          {current.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>
                {item.productName} × {item.quantity}
              </span>
              <span className="tabular-nums">{formatMinor(item.lineTotalMinor, current.currency)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Payment attempts</h3>
        {current.paymentAttempts.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">None yet.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {current.paymentAttempts.map((attempt) => (
              <li key={attempt.id}>
                {attempt.outcome} · {formatMinor(attempt.amountMinor, current.currency)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Email outbox</h3>
        {current.outboxEvents.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No confirmation events yet.</p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm text-slate-700">
            {current.outboxEvents.map((event) => (
              <li key={event.id} className="rounded border border-slate-200 px-3 py-2">
                <p>
                  {event.status} · attempts {event.attempts}
                </p>
                {event.lastError ? <p className="mt-1 text-rose-700">{event.lastError}</p> : null}
                {event.status === "pending" ? (
                  <p className="mt-1 text-slate-500">
                    Next try {new Date(event.availableAt).toLocaleTimeString()}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {message ? <p className="text-sm text-slate-600">{message}</p> : null}
    </section>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-all font-medium text-slate-900">{value}</dd>
    </div>
  );
}

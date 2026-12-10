import { useState, type ReactNode } from "react";
import { mutate } from "swr";
import { useOrder } from "../hooks/useOrders";
import { useNow } from "../hooks/useNow";
import { ApiError, getApiUrl, sendJson } from "../lib/api";
import { formatMinor } from "../lib/money";
import { formatCountdown } from "../lib/time";
import type { Customer, Order } from "../types";
import { Button, EmptyNote, Panel, SectionTitle, Skeleton, StatusPill } from "./ui";

type Props = {
  customer: Customer | null;
  orderId: string | null;
};

export const OrderDetail = ({ customer, orderId }: Props) => {
  const { data: order, error, isLoading, mutate: mutateOrder } = useOrder(orderId);
  const now = useNow();
  const [busy, setBusy] = useState<"pay-success" | "pay-failure" | "refund" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!customer) {
    return (
      <Panel>
        <SectionTitle
          title="Order actions"
          description="Pay, refund, expiry countdown, and email outbox live here."
        />
        <EmptyNote>Select a customer before managing orders.</EmptyNote>
      </Panel>
    );
  }

  if (!orderId) {
    return (
      <Panel>
        <SectionTitle
          title="Order actions"
          description="Pay, refund, expiry countdown, and email outbox live here."
        />
        <EmptyNote>Select one of {customer.name}&apos;s orders above to continue testing.</EmptyNote>
      </Panel>
    );
  }

  if (isLoading && !order) {
    return (
      <Panel aria-busy="true" aria-label="Loading order">
        <SectionTitle title="Order actions" description="Loading selected order…" />
        <div className="mb-3 flex gap-1.5">
          <Skeleton className="h-5 w-16 rounded-md" />
          <Skeleton className="h-5 w-28 rounded-md" />
        </div>
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-line bg-wash/50 p-3.5">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="space-y-1.5">
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-3.5 w-20" />
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-4/5" />
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3.5 w-40" />
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      </Panel>
    );
  }

  if (error || !order) {
    return (
      <Panel>
        <p className="text-sm text-danger">Could not load this order.</p>
      </Panel>
    );
  }

  const current = order;
  const awaitingPayment =
    current.orderStatus === "pending" &&
    (current.paymentStatus === "unpaid" || current.paymentStatus === "failed");
  const canRefund = current.orderStatus === "confirmed" && current.paymentStatus === "paid";
  const countdown = awaitingPayment ? formatCountdown(current.expiresAt, now) : null;

  const pay = async (outcome: "SUCCESS" | "FAILURE") => {
    setBusy(outcome === "SUCCESS" ? "pay-success" : "pay-failure");
    setMessage(null);
    try {
      const updated = await sendJson<Order>(`${getApiUrl()}/api/orders/${current.id}/pay`, "POST", {
        outcome,
      });
      await Promise.all([
        mutateOrder(updated, false),
        mutate(`${getApiUrl()}/api/orders`),
        mutate(`${getApiUrl()}/api/customers`),
      ]);
      setMessage(
        outcome === "SUCCESS"
          ? "Payment succeeded — confirmation email is queued."
          : "Payment failed. Order stays open until expiry.",
      );
    } catch (err) {
      setMessage(err instanceof ApiError ? err.body.error : "Payment request failed.");
    } finally {
      setBusy(null);
    }
  };

  const refund = async () => {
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
  };

  return (
    <Panel>
      <SectionTitle title="Order actions" description={current.id} />

      <div className="mb-3 flex flex-wrap gap-1.5">
        <StatusPill>{current.orderStatus}</StatusPill>
        <StatusPill tone={paymentTone(current.paymentStatus)}>
          payment {current.paymentStatus}
        </StatusPill>
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-lg border border-line bg-wash/50 p-3.5 text-sm">
        <Item label="Customer" value={current.customer.name} />
        <Item label="Email" value={current.customer.email} />
        <Item label="Country" value={current.deliveryCountry} />
        <Item label="Currency" value={current.currency} />
        <Item label="Subtotal" value={formatMinor(current.subtotalMinor, current.currency)} />
        <Item label="Discount" value={formatMinor(current.discountMinor, current.currency)} />
        <Item label="VAT" value={formatMinor(current.vatMinor, current.currency)} />
        <Item label="Total" value={formatMinor(current.totalMinor, current.currency)} />
      </dl>

      {countdown ? (
        <p className="mt-3 rounded-lg bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
          Payment window: <span className="font-semibold tabular-nums">{countdown}</span>
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="success"
          disabled={!awaitingPayment || busy !== null}
          onClick={() => void pay("SUCCESS")}
        >
          {busy === "pay-success" ? "Paying…" : "Pay success"}
        </Button>
        <Button
          variant="danger"
          disabled={!awaitingPayment || busy !== null}
          onClick={() => void pay("FAILURE")}
        >
          {busy === "pay-failure" ? "Sending…" : "Pay failure"}
        </Button>
        <Button
          variant="secondary"
          disabled={!canRefund || busy !== null}
          onClick={() => void refund()}
        >
          {busy === "refund" ? "Refunding…" : "Full refund"}
        </Button>
      </div>

      <DetailBlock title="Items">
        <ul className="space-y-1.5">
          {current.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>
                {item.productName} × {item.quantity}
              </span>
              <span className="tabular-nums">
                {formatMinor(item.lineTotalMinor, current.currency)}
              </span>
            </li>
          ))}
        </ul>
      </DetailBlock>

      <DetailBlock title="Payment attempts">
        {current.paymentAttempts.length === 0 ? (
          <p className="text-muted">None yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {current.paymentAttempts.map((attempt) => (
              <li key={attempt.id}>
                {attempt.outcome} · {formatMinor(attempt.amountMinor, current.currency)}
              </li>
            ))}
          </ul>
        )}
      </DetailBlock>

      <DetailBlock title="Email outbox">
        {current.outboxEvents.length === 0 ? (
          <p className="text-muted">No confirmation events yet.</p>
        ) : (
          <ul className="space-y-2">
            {current.outboxEvents.map((event) => (
              <li key={event.id} className="rounded-lg border border-line bg-surface px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone={outboxTone(event.status)}>{event.status}</StatusPill>
                  <span className="text-muted">attempts {event.attempts}</span>
                </div>
                {event.lastError ? <p className="mt-2 text-danger">{event.lastError}</p> : null}
                {event.status === "pending" ? (
                  <p className="mt-2 text-muted">
                    Next try {new Date(event.availableAt).toLocaleTimeString()}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </DetailBlock>

      {message ? <p className="mt-3 text-sm text-muted">{message}</p> : null}
    </Panel>
  );
};

const DetailBlock = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="mt-4">
    <h3 className="text-sm font-semibold text-ink">{title}</h3>
    <div className="mt-1.5 text-sm text-ink/80">{children}</div>
  </div>
);

const Item = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-muted">{label}</dt>
    <dd className="mt-0.5 break-all font-medium text-ink">{value}</dd>
  </div>
);

const paymentTone = (status: Order["paymentStatus"]) => {
  if (status === "paid") return "good" as const;
  if (status === "failed" || status === "expired") return "bad" as const;
  if (status === "refunded") return "warn" as const;
  return "neutral" as const;
};

const outboxTone = (status: Order["outboxEvents"][number]["status"]) => {
  if (status === "sent") return "good" as const;
  if (status === "failed") return "bad" as const;
  if (status === "processing") return "warn" as const;
  return "neutral" as const;
};

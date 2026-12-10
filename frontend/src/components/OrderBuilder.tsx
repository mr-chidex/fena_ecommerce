import { useState } from "react";
import { mutate } from "swr";
import { ApiError, getApiUrl, sendJson } from "../lib/api";
import { formatMinor } from "../lib/money";
import { previewOrder } from "../lib/pricing";
import { useCart } from "../stores/cart";
import { useSession } from "../stores/session";
import type { Customer, Order, Product } from "../types";
import { Button, FieldLabel, Panel, SectionTitle } from "./ui";

type Props = {
  customer: Customer | null;
  products: Product[];
};

export function OrderBuilder({ customer, products }: Props) {
  const quantities = useCart((state) => state.quantities);
  const clearCart = useCart((state) => state.clear);
  const selectedCouponCode = useSession((state) => state.selectedCouponCode);
  const selectCoupon = useSession((state) => state.selectCoupon);
  const selectOrder = useSession((state) => state.selectOrder);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const items = products
    .filter((product) => (quantities[product.id] ?? 0) > 0)
    .map((product) => ({ product, quantity: quantities[product.id] }));

  const coupon =
    customer?.discountCoupons.find((entry) => entry.code === selectedCouponCode && !entry.expired) ??
    null;

  const preview =
    customer && items.length > 0
      ? previewOrder({
          deliveryCountry: customer.deliveryCountry,
          currency: customer.orderCurrency,
          coupon,
          items,
        })
      : null;

  async function createOrder() {
    if (!customer || items.length === 0) {
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const order = await sendJson<Order>(`${getApiUrl()}/api/orders`, "POST", {
        email: customer.email,
        couponCode: selectedCouponCode,
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      });
      clearCart();
      selectCoupon(null);
      selectOrder(order.id);
      await Promise.all([
        mutate(`${getApiUrl()}/api/orders`),
        mutate(`${getApiUrl()}/api/products`),
        mutate(`${getApiUrl()}/api/customers`),
      ]);
      setMessage(`Order ${order.id.slice(0, 8)} created.`);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.body.error : "Could not create order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <SectionTitle
        title="Order builder"
        description="Review quantities, apply a coupon, and confirm the live totals."
      />

      {!customer ? (
        <p className="rounded-2xl bg-wash px-4 py-3 text-sm text-muted">Select a customer to continue.</p>
      ) : (
        <div className="space-y-4">
          <label className="block space-y-2">
            <FieldLabel>Coupon</FieldLabel>
            <select
              className="w-full rounded-xl border border-line bg-wash/50 px-3 py-2.5 text-sm outline-none transition focus:border-accent focus:bg-surface"
              value={selectedCouponCode ?? ""}
              onChange={(event) => selectCoupon(event.target.value || null)}
            >
              <option value="">No coupon</option>
              {customer.discountCoupons.map((entry) => (
                <option key={entry.id} value={entry.code} disabled={entry.expired}>
                  {entry.code} · {entry.discountPercentage}%
                  {entry.category ? ` · ${entry.category}` : " · all"}
                  {entry.expired ? " · expired" : ""}
                </option>
              ))}
            </select>
          </label>

          {items.length === 0 ? (
            <p className="rounded-2xl bg-wash px-4 py-3 text-sm text-muted">Add products from the catalog.</p>
          ) : preview ? (
            <div className="space-y-3 rounded-2xl bg-wash/80 px-4 py-4 text-sm">
              {preview.lines.map((line) => (
                <div key={line.productId} className="flex justify-between gap-3 text-ink/80">
                  <span>
                    {line.name} × {line.quantity}
                  </span>
                  <span className="tabular-nums">
                    {formatMinor(line.lineTotalMinor, customer.orderCurrency)}
                  </span>
                </div>
              ))}
              <div className="space-y-2 border-t border-line/80 pt-3">
                <Row label="Subtotal" value={formatMinor(preview.subtotalMinor, customer.orderCurrency)} />
                <Row label="Discount" value={formatMinor(preview.discountMinor, customer.orderCurrency)} />
                <Row
                  label={`VAT (${preview.vatRateBasisPoints / 100}%)`}
                  value={formatMinor(preview.vatMinor, customer.orderCurrency)}
                />
                <Row
                  label="Total"
                  value={formatMinor(preview.totalMinor, customer.orderCurrency)}
                  strong
                />
              </div>
            </div>
          ) : (
            <p className="rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">
              One or more selected products have no price in {customer.orderCurrency}.
            </p>
          )}

          <Button className="w-full py-3" disabled={busy || !preview} onClick={() => void createOrder()}>
            {busy ? "Creating…" : "Create order"}
          </Button>
        </div>
      )}

      {message ? <p className="mt-4 text-sm text-muted">{message}</p> : null}
    </Panel>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={`flex justify-between gap-3 ${strong ? "text-base font-semibold text-ink" : "text-muted"}`}
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

import { useState } from "react";
import { mutate } from "swr";
import { ApiError, getApiUrl, sendJson } from "../lib/api";
import { formatMinor } from "../lib/money";
import { previewOrder } from "../lib/pricing";
import { useCart } from "../stores/cart";
import { useSession } from "../stores/session";
import type { Customer, Order, Product } from "../types";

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
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Order builder</h2>
        <p className="mt-1 text-sm text-slate-600">Quantities, coupon, and live totals before create.</p>
      </div>

      {!customer ? (
        <p className="text-sm text-slate-500">Select a customer to continue.</p>
      ) : (
        <>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Coupon</span>
            <select
              className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2"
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
            <p className="text-sm text-slate-500">Add products from the catalog.</p>
          ) : preview ? (
            <div className="space-y-2 text-sm">
              {preview.lines.map((line) => (
                <div key={line.productId} className="flex justify-between gap-3 text-slate-700">
                  <span>
                    {line.name} × {line.quantity}
                  </span>
                  <span className="tabular-nums">
                    {formatMinor(line.lineTotalMinor, customer.orderCurrency)}
                  </span>
                </div>
              ))}
              <div className="border-t border-slate-200 pt-2 space-y-1">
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
            <p className="text-sm text-amber-700">
              One or more selected products have no price in {customer.orderCurrency}.
            </p>
          )}

          <button
            type="button"
            disabled={busy || !preview}
            onClick={() => void createOrder()}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40"
          >
            {busy ? "Creating…" : "Create order"}
          </button>
        </>
      )}

      {message ? <p className="text-sm text-slate-600">{message}</p> : null}
    </section>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? "font-semibold text-slate-900" : "text-slate-600"}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

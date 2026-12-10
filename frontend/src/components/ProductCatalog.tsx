import { formatMinor, priceForCurrency } from "../lib/money";
import { useCart } from "../stores/cart";
import type { Customer, Product } from "../types";

type Props = {
  products: Product[];
  customer: Customer | null;
  isLoading: boolean;
};

export function ProductCatalog({ products, customer, isLoading }: Props) {
  const quantities = useCart((state) => state.quantities);
  const setQuantity = useCart((state) => state.setQuantity);
  const currency = customer?.orderCurrency ?? "GBP";

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Products</h2>
        <p className="mt-1 text-sm text-slate-600">
          Stock and whether a price exists in the selected customer currency.
        </p>
      </div>

      {isLoading ? <p className="text-sm text-slate-500">Loading products…</p> : null}

      <ul className="divide-y divide-slate-200 border-y border-slate-200">
        {products.map((product) => {
          const price = priceForCurrency(product, currency);
          const available = price !== null;
          const quantity = quantities[product.id] ?? 0;
          const canSell =
            available && (product.inStock > 0 || product.allowSellingWhenOutOfStock);

          return (
            <li key={product.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">{product.name}</p>
                <p className="mt-1 text-sm text-slate-600">{product.shortDescription}</p>
                <p className="mt-2 text-sm text-slate-500">
                  {product.category ?? "uncategorised"} · stock {product.inStock}
                  {product.allowSellingWhenOutOfStock ? " · backorder ok" : ""}
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  {available ? formatMinor(price, currency) : `No ${currency} price`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={quantity === 0}
                  onClick={() => setQuantity(product.id, quantity - 1)}
                  className="h-9 w-9 rounded border border-slate-300 disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-8 text-center tabular-nums">{quantity}</span>
                <button
                  type="button"
                  disabled={!canSell}
                  onClick={() => setQuantity(product.id, quantity + 1)}
                  className="h-9 w-9 rounded border border-slate-300 disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

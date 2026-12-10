import { formatMinor, priceForCurrency } from "../lib/money";
import { useCart } from "../stores/cart";
import type { Customer, Product } from "../types";
import { Button, Panel, SectionTitle, StatusPill } from "./ui";

type Props = {
  products: Product[];
  customer: Customer | null;
  isLoading: boolean;
};

export const ProductCatalog = ({ products, customer, isLoading }: Props) => {
  const quantities = useCart((state) => state.quantities);
  const setQuantity = useCart((state) => state.setQuantity);
  const currency = customer?.orderCurrency ?? "GBP";

  return (
    <Panel>
      <SectionTitle
        title="Products"
        description="Stock, backorder rules, and whether a price exists in the selected currency."
      />

      {isLoading ? <p className="text-sm text-muted">Loading products…</p> : null}

      <ul className="divide-y divide-line/80">
        {products.map((product) => {
          const price = priceForCurrency(product, currency);
          const available = price !== null;
          const quantity = quantities[product.id] ?? 0;
          const canSell =
            available && (product.inStock > 0 || product.allowSellingWhenOutOfStock);

          return (
            <li
              key={product.id}
              className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold tracking-tight text-ink">{product.name}</p>
                  {!available ? <StatusPill tone="warn">No {currency} price</StatusPill> : null}
                  {product.inStock === 0 ? (
                    <StatusPill tone={product.allowSellingWhenOutOfStock ? "warn" : "bad"}>
                      {product.allowSellingWhenOutOfStock ? "Backorder" : "Out of stock"}
                    </StatusPill>
                  ) : null}
                </div>
                <p className="text-sm leading-6 text-muted">{product.shortDescription}</p>
                <p className="text-sm text-muted">
                  {product.category ?? "uncategorised"} · stock {product.inStock}
                </p>
                <p className="text-base font-semibold tabular-nums text-ink">
                  {available ? formatMinor(price, currency) : "—"}
                </p>
              </div>

              <div className="flex items-center gap-2 self-start rounded-2xl border border-line bg-wash/70 p-1.5">
                <Button
                  variant="ghost"
                  className="h-9 w-9 px-0"
                  disabled={quantity === 0}
                  onClick={() => setQuantity(product.id, quantity - 1)}
                >
                  −
                </Button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <Button
                  variant="ghost"
                  className="h-9 w-9 px-0"
                  disabled={!canSell}
                  onClick={() => setQuantity(product.id, quantity + 1)}
                >
                  +
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
};

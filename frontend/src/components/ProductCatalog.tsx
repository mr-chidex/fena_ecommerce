import { formatMinor, priceForCurrency } from "../lib/money";
import { useCart } from "../stores/cart";
import type { Customer, Product } from "../types";
import { Button, EmptyNote, Panel, SectionTitle, Skeleton, StatusPill } from "./ui";

type Props = {
  products: Product[];
  customer: Customer | null;
  isLoading: boolean;
};

export const ProductCatalog = ({ products, customer, isLoading }: Props) => {
  const quantities = useCart((state) => state.quantities);
  const setQuantity = useCart((state) => state.setQuantity);
  const currency = customer?.orderCurrency ?? "GBP";
  const locked = !customer;

  return (
    <Panel className={locked ? "opacity-90" : undefined}>
      <SectionTitle
        step={2}
        title="Add products"
        description={
          locked
            ? "Select a customer first. Prices depend on their currency."
            : `Showing prices in ${currency}. Stock and backorder rules still apply.`
        }
      />

      {locked ? (
        <EmptyNote>Choose a customer in step 1 to unlock the catalog.</EmptyNote>
      ) : null}

      {isLoading ? (
        <ul
          className={`divide-y divide-line ${locked ? "mt-3 opacity-50" : ""}`}
          aria-busy="true"
          aria-label="Loading products"
        >
          {Array.from({ length: 4 }, (_, index) => (
            <ProductRowSkeleton key={index} />
          ))}
        </ul>
      ) : (
        <ul
          className={`divide-y divide-line ${locked ? "pointer-events-none mt-3 select-none opacity-50" : ""}`}
        >
          {products.map((product) => {
            const price = priceForCurrency(product, currency);
            const available = !locked && price !== null;
            const quantity = quantities[product.id] ?? 0;
            const canSell =
              !locked &&
              available &&
              (product.inStock > 0 || product.allowSellingWhenOutOfStock);

            return (
              <li
                key={product.id}
                className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold tracking-tight text-ink">{product.name}</p>
                    {!locked && !available ? (
                      <StatusPill tone="warn">No {currency} price</StatusPill>
                    ) : null}
                    {product.inStock === 0 ? (
                      <StatusPill tone={product.allowSellingWhenOutOfStock ? "warn" : "bad"}>
                        {product.allowSellingWhenOutOfStock ? "Backorder" : "Out of stock"}
                      </StatusPill>
                    ) : null}
                  </div>
                  <p className="text-sm leading-5 text-muted">{product.shortDescription}</p>
                  <p className="text-sm text-muted">
                    {product.category ?? "uncategorised"} · stock {product.inStock}
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-ink">
                    {locked ? "—" : available ? formatMinor(price, currency) : "—"}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 self-start rounded-lg border border-line bg-wash/70 p-1">
                  <Button
                    variant="ghost"
                    className="h-8 w-8 px-0"
                    disabled={locked || quantity === 0}
                    onClick={() => setQuantity(product.id, quantity - 1)}
                  >
                    −
                  </Button>
                  <span className="w-7 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                  <Button
                    variant="ghost"
                    className="h-8 w-8 px-0"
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
      )}
    </Panel>
  );
};

const ProductRowSkeleton = () => (
  <li className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
    <div className="min-w-0 flex-1 space-y-2">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-3.5 w-full max-w-md" />
      <Skeleton className="h-3.5 w-40" />
      <Skeleton className="h-4 w-16" />
    </div>
    <Skeleton className="h-10 w-28 rounded-lg" />
  </li>
);

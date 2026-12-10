import type { Customer } from "../types";
import { useCart } from "../stores/cart";
import { useSession } from "../stores/session";
import { Panel, SectionTitle, Skeleton, StatusPill } from "./ui";

type Props = {
  customers: Customer[];
  isLoading: boolean;
};

export const CustomerSelector = ({ customers, isLoading }: Props) => {
  const selectedCustomerId = useSession((state) => state.selectedCustomerId);
  const selectCustomer = useSession((state) => state.selectCustomer);
  const clearCart = useCart((state) => state.clear);

  const choose = (customerId: string) => {
    if (customerId !== selectedCustomerId) {
      clearCart();
    }
    selectCustomer(customerId);
  };

  return (
    <Panel>
      <SectionTitle
        step={1}
        title="Select a customer"
        description="Required before browsing products or creating an order. Country and currency set pricing and VAT."
      />

      {isLoading ? (
        <div className="grid gap-2 sm:grid-cols-2" aria-busy="true" aria-label="Loading customers">
          {Array.from({ length: 4 }, (_, index) => (
            <CustomerCardSkeleton key={index} />
          ))}
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {customers.map((customer) => {
            const selected = customer.id === selectedCustomerId;
            return (
              <button
                key={customer.id}
                type="button"
                onClick={() => choose(customer.id)}
                className={`rounded-lg border px-3.5 py-3 text-left transition ${
                  selected
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-wash/50 text-ink hover:border-ink/25 hover:bg-surface"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold tracking-tight">{customer.name}</p>
                    <p className={`mt-0.5 truncate text-sm ${selected ? "text-white/70" : "text-muted"}`}>
                      {customer.email}
                    </p>
                  </div>
                  {selected ? <StatusPill tone="good">Active</StatusPill> : null}
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                  <Meta label="Country" value={customer.deliveryCountry} selected={selected} />
                  <Meta label="Currency" value={customer.orderCurrency} selected={selected} />
                  <Meta
                    label="Completed"
                    value={String(customer.completedOrdersCount)}
                    selected={selected}
                  />
                  <Meta
                    label="Abandoned"
                    value={String(customer.abandonedOrdersCount)}
                    selected={selected}
                  />
                </dl>
              </button>
            );
          })}
        </div>
      )}
    </Panel>
  );
};

const CustomerCardSkeleton = () => (
  <div className="rounded-lg border border-line bg-wash/50 px-3.5 py-3">
    <Skeleton className="h-4 w-28" />
    <Skeleton className="mt-2 h-3.5 w-40" />
    <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3.5 w-10" />
      </div>
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-14" />
        <Skeleton className="h-3.5 w-10" />
      </div>
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3.5 w-8" />
      </div>
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3.5 w-8" />
      </div>
    </div>
  </div>
);

const Meta = ({
  label,
  value,
  selected,
}: {
  label: string;
  value: string;
  selected: boolean;
}) => (
  <div>
    <dt className={selected ? "text-white/55" : "text-muted"}>{label}</dt>
    <dd className="mt-0.5 font-medium">{value}</dd>
  </div>
);

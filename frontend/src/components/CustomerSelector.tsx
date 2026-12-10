import type { Customer } from "../types";
import { useSession } from "../stores/session";
import { Panel, SectionTitle } from "./ui";

type Props = {
  customers: Customer[];
  isLoading: boolean;
};

export function CustomerSelector({ customers, isLoading }: Props) {
  const selectedCustomerId = useSession((state) => state.selectedCustomerId);
  const selectCustomer = useSession((state) => state.selectCustomer);

  return (
    <Panel>
      <SectionTitle
        title="Customer"
        description="Pick who is checking out. Country and currency drive pricing and VAT."
      />

      {isLoading ? <p className="text-sm text-muted">Loading customers…</p> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {customers.map((customer) => {
          const selected = customer.id === selectedCustomerId;
          return (
            <button
              key={customer.id}
              type="button"
              onClick={() => selectCustomer(customer.id)}
              className={`rounded-2xl border px-4 py-4 text-left transition duration-200 ${
                selected
                  ? "border-ink bg-ink text-white shadow-lg shadow-ink/10"
                  : "border-line bg-wash/60 text-ink hover:-translate-y-0.5 hover:border-ink/20 hover:bg-surface"
              }`}
            >
              <p className="font-semibold tracking-tight">{customer.name}</p>
              <p className={`mt-1 text-sm ${selected ? "text-white/70" : "text-muted"}`}>
                {customer.email}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <Meta label="Country" value={customer.deliveryCountry} selected={selected} />
                <Meta label="Currency" value={customer.orderCurrency} selected={selected} />
                <Meta label="Completed" value={String(customer.completedOrdersCount)} selected={selected} />
                <Meta label="Abandoned" value={String(customer.abandonedOrdersCount)} selected={selected} />
              </dl>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

function Meta({
  label,
  value,
  selected,
}: {
  label: string;
  value: string;
  selected: boolean;
}) {
  return (
    <div>
      <dt className={selected ? "text-white/55" : "text-muted"}>{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}

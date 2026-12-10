import type { Customer } from "../types";
import { useSession } from "../stores/session";

type Props = {
  customers: Customer[];
  isLoading: boolean;
};

export function CustomerSelector({ customers, isLoading }: Props) {
  const selectedCustomerId = useSession((state) => state.selectedCustomerId);
  const selectCustomer = useSession((state) => state.selectCustomer);

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Customer</h2>
        <p className="mt-1 text-sm text-slate-600">Country, currency, and order history for checkout.</p>
      </div>

      {isLoading ? <p className="text-sm text-slate-500">Loading customers…</p> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {customers.map((customer) => {
          const selected = customer.id === selectedCustomerId;
          return (
            <button
              key={customer.id}
              type="button"
              onClick={() => selectCustomer(customer.id)}
              className={`rounded-lg border px-4 py-3 text-left transition ${
                selected
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"
              }`}
            >
              <p className="font-medium">{customer.name}</p>
              <p className={`mt-1 text-sm ${selected ? "text-slate-300" : "text-slate-500"}`}>
                {customer.email}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className={selected ? "text-slate-400" : "text-slate-500"}>Country</dt>
                  <dd>{customer.deliveryCountry}</dd>
                </div>
                <div>
                  <dt className={selected ? "text-slate-400" : "text-slate-500"}>Currency</dt>
                  <dd>{customer.orderCurrency}</dd>
                </div>
                <div>
                  <dt className={selected ? "text-slate-400" : "text-slate-500"}>Completed</dt>
                  <dd>{customer.completedOrdersCount}</dd>
                </div>
                <div>
                  <dt className={selected ? "text-slate-400" : "text-slate-500"}>Abandoned</dt>
                  <dd>{customer.abandonedOrdersCount}</dd>
                </div>
              </dl>
            </button>
          );
        })}
      </div>
    </section>
  );
}

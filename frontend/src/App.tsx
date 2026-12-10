import { CustomerSelector } from "./components/CustomerSelector";
import { EmailSettings } from "./components/EmailSettings";
import { OrderBuilder } from "./components/OrderBuilder";
import { OrderDetail } from "./components/OrderDetail";
import { OrdersList } from "./components/OrdersList";
import { ProductCatalog } from "./components/ProductCatalog";
import { useCustomers, useProducts } from "./hooks/useCatalog";
import { useOrders } from "./hooks/useOrders";
import { useSession } from "./stores/session";

export const App = () => {
  const { data: customers = [], isLoading: customersLoading } = useCustomers();
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: orders = [], isLoading: ordersLoading } = useOrders();
  const selectedCustomerId = useSession((state) => state.selectedCustomerId);
  const selectedOrderId = useSession((state) => state.selectedOrderId);
  const customer = customers.find((entry) => entry.id === selectedCustomerId) ?? null;
  const customerOrders = customer
    ? orders.filter((order) => order.customerId === customer.id)
    : [];
  const activeOrderId =
    selectedOrderId && customerOrders.some((order) => order.id === selectedOrderId)
      ? selectedOrderId
      : null;

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Fena</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Orders demo
            </h1>
          </div>
          <ol className="flex flex-wrap gap-2 text-xs sm:text-sm">
            <GuideStep n={1} label="Customer" />
            <GuideStep n={2} label="Products" />
            <GuideStep n={3} label="Create" />
            <GuideStep n={4} label="Pay / refund" />
          </ol>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] lg:items-start lg:gap-8">
        <section className="space-y-4" aria-label="Create order">
          <ColumnLabel>Create order</ColumnLabel>
          <CustomerSelector customers={customers} isLoading={customersLoading} />
          <ProductCatalog products={products} customer={customer} isLoading={productsLoading} />
          <OrderBuilder customer={customer} products={products} />
        </section>

        <section className="space-y-4 lg:sticky lg:top-4" aria-label="Manage orders">
          <ColumnLabel>Manage & inspect</ColumnLabel>
          <OrdersList
            customer={customer}
            orders={customerOrders}
            isLoading={ordersLoading}
          />
          <OrderDetail customer={customer} orderId={activeOrderId} />
          <EmailSettings />
        </section>
      </main>
    </div>
  );
};

const ColumnLabel = ({ children }: { children: string }) => (
  <h2 className="text-xs font-semibold tracking-[0.16em] text-muted uppercase">{children}</h2>
);

const GuideStep = ({ n, label }: { n: number; label: string }) => (
  <li className="inline-flex items-center gap-1.5 rounded-md border border-line bg-wash px-2.5 py-1 text-muted">
    <span className="flex h-4 w-4 items-center justify-center rounded bg-ink text-[10px] font-semibold text-white">
      {n}
    </span>
    {label}
  </li>
);

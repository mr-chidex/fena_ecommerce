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

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line/70 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div className="rise-in">
            <p className="text-xs font-semibold tracking-[0.22em] text-accent uppercase">Fena</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Orders</h1>
          </div>
          <p className="rise-in max-w-md text-sm leading-6 text-muted [animation-delay:80ms]">
            Create orders, simulate payments, and watch expiry and email delivery without leaving
            the desk.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)] lg:gap-8">
        <div className="space-y-6">
          <CustomerSelector customers={customers} isLoading={customersLoading} />
          <ProductCatalog products={products} customer={customer} isLoading={productsLoading} />
          <OrderBuilder customer={customer} products={products} />
        </div>

        <div className="space-y-6 lg:sticky lg:top-4 lg:self-start">
          <EmailSettings />
          <OrdersList orders={orders} isLoading={ordersLoading} />
          <OrderDetail orderId={selectedOrderId} />
        </div>
      </main>
    </div>
  );
};

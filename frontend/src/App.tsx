import { CustomerSelector } from "./components/CustomerSelector";
import { EmailSettings } from "./components/EmailSettings";
import { OrderBuilder } from "./components/OrderBuilder";
import { OrderDetail } from "./components/OrderDetail";
import { OrdersList } from "./components/OrdersList";
import { ProductCatalog } from "./components/ProductCatalog";
import { useCustomers, useProducts } from "./hooks/useCatalog";
import { useOrders } from "./hooks/useOrders";
import { useSession } from "./stores/session";

export function App() {
  const { data: customers = [], isLoading: customersLoading } = useCustomers();
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: orders = [], isLoading: ordersLoading } = useOrders();
  const selectedCustomerId = useSession((state) => state.selectedCustomerId);
  const selectedOrderId = useSession((state) => state.selectedOrderId);
  const customer = customers.find((entry) => entry.id === selectedCustomerId) ?? null;

  return (
    <div className="min-h-dvh bg-[radial-gradient(circle_at_top,_#e8eef7,_#f8fafc_45%)]">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <p className="text-sm font-semibold tracking-[0.18em] text-slate-500 uppercase">Fena</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Orders
            </h1>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            Browse products, create orders, simulate payments, and watch expiry and email outbox
            behaviour.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-8">
          <CustomerSelector customers={customers} isLoading={customersLoading} />
          <ProductCatalog
            products={products}
            customer={customer}
            isLoading={productsLoading}
          />
          <OrderBuilder customer={customer} products={products} />
        </div>

        <div className="space-y-8 lg:sticky lg:top-4 lg:self-start">
          <EmailSettings />
          <OrdersList orders={orders} isLoading={ordersLoading} />
          <OrderDetail orderId={selectedOrderId} />
        </div>
      </main>
    </div>
  );
}

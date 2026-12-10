export type DeliveryCountry = "GB" | "IE";
export type OrderCurrency = "GBP" | "EUR";
export type ProductCategory = "furniture" | "electronics";

export type DiscountCoupon = {
  id: string;
  code: string;
  expired: boolean;
  discountPercentage: number;
  category: ProductCategory | null;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  deliveryCountry: DeliveryCountry;
  orderCurrency: OrderCurrency;
  completedOrdersCount: number;
  abandonedOrdersCount: number;
  discountCoupons: DiscountCoupon[];
};

export type Product = {
  id: string;
  name: string;
  shortDescription: string;
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  category: ProductCategory | null;
  gbpMinor: number | null;
  eurMinor: number | null;
};

export type OrderItem = {
  id: string;
  productId: string;
  productName: string;
  category: ProductCategory | null;
  quantity: number;
  unitPriceMinor: number;
  lineSubtotalMinor: number;
  discountMinor: number;
  vatMinor: number;
  lineTotalMinor: number;
};

export type PaymentAttempt = {
  id: string;
  outcome: "succeeded" | "failed";
  amountMinor: number;
  createdAt: string;
};

export type OutboxEvent = {
  id: string;
  type: "order_confirmation_email";
  status: "pending" | "processing" | "sent" | "failed";
  attempts: number;
  availableAt: string;
  lastError: string | null;
  createdAt: string;
  processedAt: string | null;
};

export type Order = {
  id: string;
  customerId: string;
  orderStatus: "pending" | "confirmed" | "refunded";
  paymentStatus: "unpaid" | "failed" | "paid" | "expired" | "refunded";
  deliveryCountry: DeliveryCountry;
  currency: OrderCurrency;
  vatRateBasisPoints: number;
  couponCode: string | null;
  discountPercentage: number;
  discountCategory: ProductCategory | null;
  subtotalMinor: number;
  discountMinor: number;
  vatMinor: number;
  totalMinor: number;
  expiresAt: string;
  createdAt: string;
  paidAt: string | null;
  refundedAt: string | null;
  customer: { id: string; name: string; email: string };
  items: OrderItem[];
  paymentAttempts: PaymentAttempt[];
  outboxEvents: OutboxEvent[];
};

export type RuntimeSettings = {
  emailForceFail: boolean;
  emailFailureRate: number;
};

export type ApiErrorBody = {
  error: string;
  productId?: string;
  issues?: unknown;
};

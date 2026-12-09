export const DeliveryCountry = {
  GB: "GB",
  IE: "IE",
} as const;

export type DeliveryCountry = (typeof DeliveryCountry)[keyof typeof DeliveryCountry];

export const OrderCurrency = {
  GBP: "GBP",
  EUR: "EUR",
} as const;

export type OrderCurrency = (typeof OrderCurrency)[keyof typeof OrderCurrency];

export const ProductCategory = {
  furniture: "furniture",
  electronics: "electronics",
} as const;

export type ProductCategory = (typeof ProductCategory)[keyof typeof ProductCategory];

export const OrderStatus = {
  pending: "pending",
  confirmed: "confirmed",
  refunded: "refunded",
} as const;

export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const PaymentStatus = {
  unpaid: "unpaid",
  failed: "failed",
  paid: "paid",
  expired: "expired",
  refunded: "refunded",
} as const;

export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export type CustomerRecord = {
  id: string;
  email: string;
};

export type CouponRecord = {
  code: string;
  customerId: string;
  expired: boolean;
  discountPercentage: number;
  category: ProductCategory | null;
};

export type ProductRecord = {
  id: string;
  name: string;
  category: ProductCategory | null;
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  gbpMinor: number | null;
  eurMinor: number | null;
};

export type OrderLineRequest = {
  product: ProductRecord;
  quantity: number;
};

export type PricedLineInput = {
  productId: string;
  productName: string;
  category: ProductCategory | null;
  quantity: number;
  unitPriceMinor: number;
};

export type PricedLine = PricedLineInput & {
  lineSubtotalMinor: number;
  discountMinor: number;
  vatMinor: number;
  lineTotalMinor: number;
};

export type PriceQuote = {
  deliveryCountry: DeliveryCountry;
  currency: OrderCurrency;
  vatRateBasisPoints: number;
  couponCode: string | null;
  discountPercentage: number;
  discountCategory: ProductCategory | null;
  lines: PricedLine[];
  subtotalMinor: number;
  discountMinor: number;
  vatMinor: number;
  totalMinor: number;
};

export type OrderDraftError =
  | "customer_not_found"
  | "empty_order"
  | "invalid_quantity"
  | "product_not_priced"
  | "coupon_not_found"
  | "coupon_expired"
  | "insufficient_stock";

export type OrderDraftResult =
  | { ok: true; lines: PricedLineInput[]; coupon: CouponRecord | null }
  | { ok: false; code: OrderDraftError; productId?: string };

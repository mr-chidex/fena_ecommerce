import {
  DeliveryCountry,
  OrderCurrency,
  ProductCategory,
} from "../src/generated/prisma/client.js";
import { getPrisma } from "../src/db.js";

const prisma = getPrisma();

type CouponSeed = {
  code: string;
  expired: boolean;
  discountPercentage: number;
  category: (typeof ProductCategory)[keyof typeof ProductCategory] | null;
};

type CustomerSeed = {
  name: string;
  email: string;
  deliveryCountry: (typeof DeliveryCountry)[keyof typeof DeliveryCountry];
  orderCurrency: (typeof OrderCurrency)[keyof typeof OrderCurrency];
  completedOrdersCount: number;
  abandonedOrdersCount: number;
  discountCoupons: CouponSeed[];
};

type ProductSeed = {
  id: string;
  name: string;
  shortDescription: string;
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  category: (typeof ProductCategory)[keyof typeof ProductCategory] | null;
  gbpMinor: number | null;
  eurMinor: number | null;
};

const customers: CustomerSeed[] = [
  {
    name: "Maya Ellis",
    email: "maya.ellis@example.com",
    deliveryCountry: DeliveryCountry.GB,
    orderCurrency: OrderCurrency.GBP,
    completedOrdersCount: 3,
    abandonedOrdersCount: 1,
    discountCoupons: [
      { code: "WELCOME10", expired: false, discountPercentage: 10, category: null },
      { code: "SOFA20", expired: false, discountPercentage: 20, category: ProductCategory.furniture },
      { code: "TECH15", expired: true, discountPercentage: 15, category: ProductCategory.electronics },
    ],
  },
  {
    name: "Cian Byrne",
    email: "cian.byrne@example.ie",
    deliveryCountry: DeliveryCountry.IE,
    orderCurrency: OrderCurrency.EUR,
    completedOrdersCount: 1,
    abandonedOrdersCount: 2,
    discountCoupons: [
      { code: "EIRE10", expired: false, discountPercentage: 10, category: null },
      { code: "GADGET12", expired: false, discountPercentage: 12, category: ProductCategory.electronics },
      { code: "ARCHIVE30", expired: true, discountPercentage: 30, category: ProductCategory.furniture },
    ],
  },
];

const products: ProductSeed[] = [
  {
    id: "prod_oak_dining_chair",
    name: "Oak dining chair",
    shortDescription: "Solid oak chair with a linen seat.",
    inStock: 14,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.furniture,
    gbpMinor: 12500,
    eurMinor: 14500,
  },
  {
    id: "prod_noise_cancelling_headphones",
    name: "Noise-cancelling headphones",
    shortDescription: "Wireless headphones with a 30-hour battery.",
    inStock: 6,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.electronics,
    gbpMinor: 8999,
    eurMinor: 9999,
  },
  {
    id: "prod_brass_desk_lamp",
    name: "Brass desk lamp",
    shortDescription: "Adjustable brass lamp sold in pounds only.",
    inStock: 4,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.furniture,
    gbpMinor: 4200,
    eurMinor: null,
  },
  {
    id: "prod_wool_throw",
    name: "Wool throw",
    shortDescription: "Irish wool throw sold in euros only.",
    inStock: 9,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.furniture,
    gbpMinor: null,
    eurMinor: 3800,
  },
  {
    id: "prod_bookshelf_speaker",
    name: "Bookshelf speaker",
    shortDescription: "Sold out, and not available to backorder.",
    inStock: 0,
    allowSellingWhenOutOfStock: false,
    category: ProductCategory.electronics,
    gbpMinor: 7500,
    eurMinor: 8500,
  },
  {
    id: "prod_pine_bookshelf",
    name: "Pine bookshelf",
    shortDescription: "Sold out, but available to backorder.",
    inStock: 0,
    allowSellingWhenOutOfStock: true,
    category: ProductCategory.furniture,
    gbpMinor: 22000,
    eurMinor: 25000,
  },
  {
    id: "prod_gift_box",
    name: "Plain gift box",
    shortDescription: "Uncategorised packaging, priced in both currencies.",
    inStock: 40,
    allowSellingWhenOutOfStock: false,
    category: null,
    gbpMinor: 500,
    eurMinor: 600,
  },
];

async function seedCustomers() {
  for (const customer of customers) {
    const saved = await prisma.customer.upsert({
      where: { email: customer.email },
      create: {
        name: customer.name,
        email: customer.email,
        deliveryCountry: customer.deliveryCountry,
        orderCurrency: customer.orderCurrency,
        completedOrdersCount: customer.completedOrdersCount,
        abandonedOrdersCount: customer.abandonedOrdersCount,
      },
      update: {
        name: customer.name,
        deliveryCountry: customer.deliveryCountry,
        orderCurrency: customer.orderCurrency,
      },
    });

    for (const coupon of customer.discountCoupons) {
      await prisma.discountCoupon.upsert({
        where: {
          customerId_code: {
            customerId: saved.id,
            code: coupon.code,
          },
        },
        create: {
          customerId: saved.id,
          code: coupon.code,
          expired: coupon.expired,
          discountPercentage: coupon.discountPercentage,
          category: coupon.category,
        },
        update: {
          expired: coupon.expired,
          discountPercentage: coupon.discountPercentage,
          category: coupon.category,
        },
      });
    }
  }
}

async function seedProducts() {
  for (const product of products) {
    await prisma.product.upsert({
      where: { id: product.id },
      create: product,
      update: {
        name: product.name,
        shortDescription: product.shortDescription,
        inStock: product.inStock,
        allowSellingWhenOutOfStock: product.allowSellingWhenOutOfStock,
        category: product.category,
        gbpMinor: product.gbpMinor,
        eurMinor: product.eurMinor,
      },
    });
  }
}

async function main() {
  await seedCustomers();
  await seedProducts();
  console.log(`Seeded ${customers.length} customers and ${products.length} products.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

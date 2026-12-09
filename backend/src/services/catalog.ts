import { getPrisma } from "../db.js";

export function listCustomers() {
  return getPrisma().customer.findMany({
    orderBy: { name: "asc" },
    include: { discountCoupons: true },
  });
}

export function listProducts() {
  return getPrisma().product.findMany({
    orderBy: { name: "asc" },
  });
}

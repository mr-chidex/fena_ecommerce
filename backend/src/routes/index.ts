import type { Express } from "express";
import { customersRouter } from "./customers.js";
import { ordersRouter } from "./orders.js";
import { productsRouter } from "./products.js";

export function registerRoutes(app: Express) {
  app.use("/api/customers", customersRouter);
  app.use("/api/products", productsRouter);
  app.use("/api/orders", ordersRouter);
}

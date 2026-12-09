import { Router } from "express";
import * as orders from "../controllers/orders.js";

export const ordersRouter = Router();

ordersRouter.get("/", orders.list);
ordersRouter.get("/:id", orders.get);
ordersRouter.post("/", orders.create);
ordersRouter.post("/:id/pay", orders.pay);
ordersRouter.post("/:id/refund", orders.refund);

import { Router } from "express";
import * as products from "../controllers/products.js";

export const productsRouter = Router();

productsRouter.get("/", products.list);

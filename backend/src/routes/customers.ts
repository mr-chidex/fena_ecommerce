import { Router } from "express";
import * as customers from "../controllers/customers.js";

export const customersRouter = Router();

customersRouter.get("/", customers.list);

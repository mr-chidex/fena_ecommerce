import type { Request, Response } from "express";
import { listCustomers } from "../services/catalog.js";

export async function list(_req: Request, res: Response) {
  res.json(await listCustomers());
}

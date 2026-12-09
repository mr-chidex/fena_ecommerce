import type { Request, Response } from "express";
import { listProducts } from "../services/catalog.js";

export async function list(_req: Request, res: Response) {
  res.json(await listProducts());
}

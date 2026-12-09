import type { Request, Response } from "express";
import { z } from "zod";
import { ServiceError } from "../services/errors.js";
import { createOrder, getOrder, listOrders, payOrder, refundOrder } from "../services/orders.js";

const createOrderBody = z.object({
  email: z.string().trim().pipe(z.email()),
  couponCode: z.string().trim().min(1).nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});

const payBody = z.object({
  outcome: z.enum(["SUCCESS", "FAILURE"]),
});

export async function list(_req: Request, res: Response) {
  res.json(await listOrders());
}

export async function get(req: Request, res: Response) {
  res.json(await getOrder(paramId(req.params.id)));
}

export async function create(req: Request, res: Response) {
  const body = createOrderBody.parse(req.body);
  const order = await createOrder(body);
  res.status(201).json(order);
}

export async function pay(req: Request, res: Response) {
  const body = payBody.parse(req.body);
  res.json(await payOrder(paramId(req.params.id), body.outcome));
}

export async function refund(req: Request, res: Response) {
  res.json(await refundOrder(paramId(req.params.id)));
}

function paramId(value: string | string[] | undefined): string {
  const id = Array.isArray(value) ? value[0] : value;
  if (!id) {
    throw new ServiceError(400, "validation_error");
  }
  return id;
}

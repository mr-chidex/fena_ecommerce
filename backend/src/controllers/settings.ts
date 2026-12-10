import type { Request, Response } from "express";
import { z } from "zod";
import { getRuntimeSettings, updateRuntimeSettings } from "../runtime-settings.js";

const patchBody = z.object({
  emailForceFail: z.boolean().optional(),
  emailFailureRate: z.number().min(0).max(1).optional(),
});

export async function get(_req: Request, res: Response) {
  res.json(getRuntimeSettings());
}

export async function patch(req: Request, res: Response) {
  const body = patchBody.parse(req.body);
  res.json(updateRuntimeSettings(body));
}

import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { ServiceError } from "../services/errors.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: "validation_error", issues: error.issues });
    return;
  }

  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ error: "validation_error" });
    return;
  }

  if (error instanceof ServiceError) {
    res.status(error.status).json({ error: error.code, ...error.details });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "internal_error" });
};

import cors from "cors";
import express from "express";
import { env } from "./env.js";
import { errorHandler } from "./middleware/error.js";
import { registerRoutes } from "./routes/index.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  registerRoutes(app);
  app.use(errorHandler);

  return app;
}

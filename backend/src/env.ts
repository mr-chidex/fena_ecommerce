import { config } from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

config({ path: path.resolve(backendRoot, "../.env") });
config({ path: path.resolve(backendRoot, "../.env.example") });
config({ path: path.resolve(backendRoot, ".env"), override: true });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1).optional(),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
  EXPIRY_WORKER_INTERVAL_MS: z.coerce.number().int().positive().default(15_000),
  OUTBOX_WORKER_INTERVAL_MS: z.coerce.number().int().positive().default(5_000),
  OUTBOX_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  OUTBOX_BASE_BACKOFF_MS: z.coerce.number().int().positive().default(5_000),
  OUTBOX_EMAIL_FAILURE_RATE: z.coerce.number().min(0).max(1).default(0),
  OUTBOX_EMAIL_FORCE_FAIL: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  OUTBOX_EMAIL_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
});

export const env = envSchema.parse(process.env);

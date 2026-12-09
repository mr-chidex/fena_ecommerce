import { config } from "dotenv";
import path from "node:path";
import { defineConfig } from "prisma/config";

const backendRoot = import.meta.dirname;

config({ path: path.resolve(backendRoot, "../.env") });
config({ path: path.resolve(backendRoot, "../.env.example") });
config({ path: path.resolve(backendRoot, ".env"), override: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});

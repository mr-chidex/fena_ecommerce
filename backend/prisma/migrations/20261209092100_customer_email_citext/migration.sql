-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "citext";

-- AlterTable
ALTER TABLE "Customer" ALTER COLUMN "email" SET DATA TYPE CITEXT;

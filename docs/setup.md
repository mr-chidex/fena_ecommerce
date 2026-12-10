# 8.2 Setup Instructions

Node.js **22+** is required. The app needs a reachable PostgreSQL instance via `DATABASE_URL` (local host Postgres, or any hosted Postgres URL — Prisma Console / Prisma Postgres, Neon, Supabase, etc.). No Docker is required for local development.

## Prerequisites

- Node.js `>= 22` and npm
- A PostgreSQL database you can connect to (local install **or** a cloud/provider URL)

### Local Postgres (optional path)

If using a machine-local server (Homebrew, Postgres.app, or the official installer), create an empty database:

```bash
createdb fena_ecommerce
```

If your Postgres role is not your OS username, adjust the connection string accordingly.

### Hosted / Prisma Console

Skip `createdb` if the database already exists in the provider. Copy the connection string from Prisma Console (or Neon, Supabase, etc.) and use it as `DATABASE_URL` in `.env`.

## Environment

From the repository root:

```bash
cp .env.example .env
```

**Required:** replace the placeholder `DATABASE_URL` with a connection string that actually reaches your database. Migrate and seed will fail with Prisma `P1001` / `ECONNREFUSED` if Postgres is down or the URL is wrong (for example still using `USER@localhost:5432` while nothing is listening).

Example local shape (no secrets committed):

```env
DATABASE_URL="postgresql://USER@localhost:5432/fena_ecommerce?schema=public"
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
VITE_API_URL=http://localhost:3001

EXPIRY_WORKER_INTERVAL_MS=15000
OUTBOX_WORKER_INTERVAL_MS=5000
OUTBOX_MAX_ATTEMPTS=5
OUTBOX_BASE_BACKOFF_MS=5000
OUTBOX_EMAIL_FAILURE_RATE=0
OUTBOX_EMAIL_FORCE_FAIL=false
OUTBOX_EMAIL_ENABLED=true
```

| Variable                    | Purpose                                                                       |
| --------------------------- | ----------------------------------------------------------------------------- |
| `DATABASE_URL`              | **Required.** Reachable Postgres URL for Prisma (local or any provider)       |
| `PORT`                      | Backend HTTP port (default `3001`)                                            |
| `CORS_ORIGIN`               | Allowed browser origin for the Vite app                                       |
| `VITE_API_URL`              | Frontend API base URL                                                         |
| `EXPIRY_WORKER_INTERVAL_MS` | How often unpaid orders are scanned for expiry                                |
| `OUTBOX_WORKER_INTERVAL_MS` | How often confirmation emails are processed                                   |
| `OUTBOX_MAX_ATTEMPTS`       | Max delivery attempts before terminal failure                                 |
| `OUTBOX_BASE_BACKOFF_MS`    | Base delay for exponential email retries                                      |
| `OUTBOX_EMAIL_*`            | Simulated email failure defaults (overridable at runtime via `/api/settings`) |

## Install, migrate, seed

```bash
npm install
npm run db:migrate
npm run db:seed
```

`db:migrate` and `db:seed` both run `prisma generate` first so the gitignored client under `backend/src/generated/prisma` exists before migrations or seed import it. You can also run generate alone with `npm run db:generate`.

- Migrations live under `backend/prisma/migrations`.
- Seed data is generated idempotently by `backend/prisma/seed.ts` (customers, coupons, products). No external seed file was provided with the brief.

Useful workspace aliases:

```bash
npm run db:migrate    # prisma migrate dev (backend)
npm run db:seed       # prisma db seed (backend)
npm run db:studio -w backend   # optional Prisma Studio
```

## Run the application

Both apps (from repo root):

```bash
npm run dev
```

Or separately:

```bash
npm run dev:backend    # http://localhost:3001
npm run dev:frontend   # http://localhost:5173
```

Open the storefront at `http://localhost:5173`. The UI is customer-scoped: select a customer first, then shop, create an order, and use the right-hand panel to pay, refund, watch expiry, and inspect the email outbox.

## Tests

```bash
npm test -w backend
```

Covers domain pricing/order-state, order API flows (create/pay/refund/expiry/races), and worker behaviour (expiry + outbox retries).

## Quick verification checklist

1. Backend logs `Backend listening on http://localhost:3001` and starts `ExpiryWorker` / `OutboxEmailWorker`.
2. Frontend loads customers and products after migrate + seed.
3. Creating an order reserves stock; pay success confirms the order and enqueues a confirmation outbox event.
4. Email test controls can force outbox failures without rolling back payment.

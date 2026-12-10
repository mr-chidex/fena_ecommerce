# Fena — Orders module (full-stack assessment)

E-commerce **Orders** feature on a Node.js / TypeScript / React stack with local PostgreSQL (no Docker). Includes pricing/VAT/coupons, stock reservation, simulated payments, expiry, transactional email outbox, API tests, and a demo storefront.

## Documentation map (deliverables 8.2–8.7)

| Section | Topic                                      | Doc                                                                            |
| ------- | ------------------------------------------ | ------------------------------------------------------------------------------ |
| 8.2     | Setup instructions                         | [docs/setup.md](docs/setup.md)                                                 |
| 8.3     | Architecture diagram & local vs production | [docs/architecture.md](docs/architecture.md)                                   |
| 8.4     | Decisions, assumptions, limitations        | [docs/decisions-assumptions.md](docs/decisions-assumptions.md)                 |
| 8.5     | Automated tests                            | `npm test -w backend` — `backend/tests/*`, `backend/src/domain/domain.test.ts` |
| 8.6     | Production readiness                       | [docs/production-readiness.md](docs/production-readiness.md)                   |
| 8.7     | AI-assisted development                    | [docs/ai-assisted-development.md](docs/ai-assisted-development.md)             |

---

## 8.2 Setup instructions

**Requirements:** Node.js `>= 22`, npm, and a reachable PostgreSQL database (no Docker required locally).

`DATABASE_URL` must be a real, working Postgres connection string before `db:migrate` / `db:seed`. Leaving the `.env.example` placeholder (`USER@localhost…`) unchanged, or pointing at a DB that is not running, produces Prisma `P1001` / `ECONNREFUSED` errors.

Any valid Postgres URL works: local Postgres, Prisma Console / Prisma Postgres, Neon, Supabase, RDS, etc. Paste the provider’s connection string into `.env` as `DATABASE_URL`.

```bash
# 1. Create DB (local only — skip if using a hosted URL)
createdb fena_ecommerce

# 2. Env
cp .env.example .env
# Required: set DATABASE_URL to a reachable Postgres URL, e.g.
# postgresql://USER@localhost:5432/fena_ecommerce?schema=public
# or the connection string from Prisma Console / your cloud provider

# 3. Install, migrate, seed
npm install
npm run db:migrate
npm run db:seed

# 4. Run API + UI
npm run dev
```

- Backend: `http://localhost:3001`
- Frontend: `http://localhost:5173`

```bash
npm run dev:backend
npm run dev:frontend
npm test -w backend
```

Key env vars (see `.env.example`): `DATABASE_URL`, `PORT`, `CORS_ORIGIN`, `VITE_API_URL`, worker intervals, and outbox retry / simulated email failure settings. Full detail: [docs/setup.md](docs/setup.md).

**Demo flow:** select a customer → add products → create order → open the order → simulate pay success/failure or wait for expiry → inspect email outbox (optional email failure controls).

---

## 8.3 High-level architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    Browser[React storefront]
  end

  subgraph edge [Edge]
    LB[Load balancer / reverse proxy]
  end

  subgraph app [Application tier]
    API1[API instance A]
    API2[API instance B]
    ExpW[Expiry workers]
    MailW[Outbox / email workers]
  end

  subgraph data [Data tier]
    PG[(PostgreSQL primary)]
  end

  subgraph async [Async - production]
    Queue[Message queue]
    MailProvider[Email provider]
  end

  Browser --> LB
  LB --> API1
  LB --> API2
  API1 --> PG
  API2 --> PG
  ExpW --> PG
  MailW --> PG
  MailW --> Queue
  Queue --> MailProvider
```

| Local (this repo)                                  | Production-oriented                                        |
| -------------------------------------------------- | ---------------------------------------------------------- |
| One Express process + in-process interval workers  | Multiple API instances; dedicated worker services          |
| Host Postgres                                      | Managed Postgres + pooling/backups                         |
| Simulated pay + email (outbox still durable in DB) | Real PSP + email provider; queue optional in front of send |
| UI customer picker (no auth)                       | AuthN/AuthZ; server-enforced customer scope                |

Implemented locally: order API, domain pricing/state, Prisma migrations/seed, expiry + outbox workers with claim/retry, React demo UI.  
Simulated: payment outcomes, email delivery failures.  
Still needed for production: [docs/production-readiness.md](docs/production-readiness.md). Full write-up: [docs/architecture.md](docs/architecture.md).

---

## 8.4 Technical decisions, assumptions, limitations

**Decisions:** Express/Prisma/Zod/Vitest; React/Vite/SWR/Zustand; routes → controllers → services → domain; transactional outbox for confirmation email; conditional `updateMany` for pay/refund/expiry/outbox races; in-process workers for a simple local run without Docker.

**Assumptions (brief gaps filled):** 10-minute payment window; VAT 20% GB / 23% IE (basis points); category coupons; failed pay stays pending until expiry; full refund only; email failure does not undo payment; case-insensitive customer email (`citext`); no auth in scope.

**Limitations:** simulated pay/email; in-memory runtime email settings; UI-side order filtering by customer; backend-focused automated tests; polling workers rather than a real queue.

Details: [docs/decisions-assumptions.md](docs/decisions-assumptions.md).

---

## 8.5 Automated tests

```bash
npm test -w backend
```

| Area                                       | Location                            |
| ------------------------------------------ | ----------------------------------- |
| Pricing & order-state domain               | `backend/src/domain/domain.test.ts` |
| Order API (create/pay/refund/expiry/races) | `backend/tests/orders.api.test.ts`  |
| Expiry & outbox workers                    | `backend/tests/workers.test.ts`     |
| Pricing helpers                            | `backend/tests/pricing.test.ts`     |

---

## 8.6 Production readiness

Before a real deploy: managed DB, multi-instance API, separate workers, real payments and email, auth, shared config/secrets, observability, CI migrations, hardening. Checklist: [docs/production-readiness.md](docs/production-readiness.md).

---

## 8.7 AI-assisted development

AI was used as a pair-programmer for planning, implementation, and docs, with human ownership of assumptions, concurrency design, and review. Short curated notes and a few representative prompts: [docs/ai-assisted-development.md](docs/ai-assisted-development.md).

---

## Repository layout

```
backend/     Express API, Prisma, domain, workers, tests
frontend/    Vite React storefront
docs/        Assessment write-ups (8.2–8.7)
.env.example Local Postgres-oriented env template
```

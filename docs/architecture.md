# 8.3 High-Level Architecture

## Production-oriented architecture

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
    Replica[(Read replica - optional)]
  end

  subgraph async [Async / messaging - production]
    Queue[Message queue / outbox poller]
    MailProvider[Email provider]
    Sched[Scheduler / cron for expiry sweeps]
  end

  Browser --> LB
  LB --> API1
  LB --> API2
  API1 --> PG
  API2 --> PG
  API1 -.reads.-> Replica
  ExpW --> PG
  MailW --> PG
  MailW --> Queue
  Queue --> MailProvider
  Sched --> ExpW
```

### Component responsibilities

| Component | Responsibility |
| --- | --- |
| React storefront | Customer selection, cart preview, order create/pay/refund UI, runtime email-simulation controls |
| API (Express) | HTTP surface for catalog, orders, settings; validates input; orchestrates transactions |
| Domain layer | Pure pricing, VAT, coupon applicability, and order-state transitions |
| PostgreSQL | Source of truth for customers, products, stock, orders, payment attempts, outbox events |
| Expiry worker | Independently marks unpaid orders expired after the payment window; restores stock; increments abandoned counts |
| Outbox email worker | Reliably delivers order-confirmation emails with claim/retry/backoff semantics |
| Message queue / provider (production) | Decouple email sending from the API process; absorb provider outages |
| Load balancer | Spread API traffic across instances; health checks |

### Main data flows

1. **Create order** — API validates customer/coupon/stock/currency pricing in a transaction, decrements stock, persists pending order with a 10-minute payment window.
2. **Pay** — Conditional update prevents double-pay races; success confirms the order, records a payment attempt, writes an `order_confirmation_email` outbox row.
3. **Expire** — Background worker claims due pending orders, sets `paymentStatus=expired`, restores stock, increments `abandonedOrdersCount`.
4. **Confirm email** — Outbox worker claims pending events, simulates (or in production sends) email, marks `sent` or schedules retry until max attempts.
5. **Refund** — Conditional update on confirmed/paid orders; restores stock; updates counters.

## Local vs production breakdown

| Concern | Local (this repo) | Production target |
| --- | --- | --- |
| Database | Single local PostgreSQL | Managed Postgres with backups, HA, connection pooling |
| API | One Express process | Multiple API instances behind a load balancer |
| Expiry | In-process interval worker (`ExpiryWorker`) | Dedicated worker deployment or scheduled job; still DB-driven claim updates |
| Email | In-process outbox worker + **simulated** send (failure rate / force-fail via settings) | Real provider (SES/SendGrid/etc.) + durable queue; same transactional outbox pattern |
| Auth / multi-tenant access | None (assessment scope); UI scopes by selected customer | Authentication, authorisation, customer identity from session/token |
| Secrets / config | Root `.env` | Secret manager + per-environment config |
| Observability | Console logs | Structured logs, metrics, tracing, alerts on worker lag / outbox depth |
| Frontend hosting | Vite dev server | Static CDN / object storage + HTTPS |

### What is implemented locally

- Full order lifecycle API and React demo UI
- Prisma schema/migrations/seed against host Postgres
- Domain pricing and state machine
- Conditional `updateMany` race handling for pay / refund / expiry / outbox claim
- In-process expiry and outbox workers co-located with the API for a simple local run

### What is simulated

- Payment gateway outcomes (`SUCCESS` / `FAILURE` request body)
- Email delivery (no real SMTP/API; configurable failure injection)
- Multi-instance behaviour (workers are safe to run concurrently via claim semantics, but only one process is started by default)

### What is still required before production

See [production-readiness.md](./production-readiness.md) for the deployment checklist (auth, real email, separate workers, hardening, observability, etc.).

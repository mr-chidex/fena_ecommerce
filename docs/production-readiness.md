# 8.6 Production Readiness

The local app demonstrates behaviour suitable for a production *design*. Deploying for real would require the following additional steps and changes.

## Infrastructure

1. **Managed PostgreSQL** with automated backups, point-in-time recovery, and connection pooling (PgBouncer / provider pooler).
2. **Multiple API instances** behind a load balancer with health and readiness probes.
3. **Separate worker deployments** for expiry and outbox/email processing (same claim logic; stop co-locating with API in the default process).
4. **Message queue** (SQS, Pub/Sub, RabbitMQ, etc.) in front of the email provider, or keep DB outbox + dedicated pollers with alerting on lag.
5. **Object storage / CDN** for the built frontend (`npm run build -w frontend`).
6. **TLS termination**, WAF/rate limits, and private networking between app and database.

## Application changes

1. **Authentication and authorisation** — replace demo customer selection with real identity; enforce that customers only read/mutate their own orders (move customer scoping into the API).
2. **Real payment provider** — replace simulated `SUCCESS`/`FAILURE` with PSP checkout + webhooks; store provider payment IDs; make webhook handlers idempotent.
3. **Real email provider** — swap the simulated send in the outbox worker for SES/SendGrid/Postmark; add templates, suppression lists, and bounce/complaint handling.
4. **Shared runtime config** — move email failure toggles (or feature flags) out of process memory into Redis/DB/config service if multiple API instances must agree.
5. **Idempotency keys** on create/pay/refund for client retries.
6. **Stricter input limits**, pagination on order lists, and API versioning as the surface grows.
7. **Structured logging**, metrics (order create rate, pay success/fail, outbox depth, worker tick duration), and distributed tracing.
8. **Secrets management** — no `.env` files on servers; inject `DATABASE_URL` and provider keys from a vault.
9. **Migrations in CI/CD** — run Prisma migrate as a release step; never against production from a laptop.
10. **Hardened CORS**, security headers, and dependency scanning in CI.

## Operability

- Alerts on: outbox events stuck in `pending`/`processing`, expiry worker lag past the payment window, elevated 5xx rates, DB connection saturation.
- Runbooks for: failed email bursts, stock inconsistency reconciliation, partial outage of payment or email providers.
- Load testing around concurrent checkout and payment races (the conditional updates are the critical path).
- Data retention / GDPR deletion flows for customers and order PII (out of assessment scope, required for real ops).

## What can stay as-is conceptually

- Domain pricing and order-state rules
- Transactional outbox pattern
- Conditional DB claims for concurrency
- Separation of API vs background responsibilities

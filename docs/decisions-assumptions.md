# 8.4 Technical Decisions, Assumptions, and Limitations

## Technical and architectural decisions

### Stack

| Choice | Why |
| --- | --- |
| Express + TypeScript | Matches the brief’s Node/TS requirement; thin HTTP layer over services |
| Prisma 7 + PostgreSQL | Typed schema, migrations, and solid transactional support; Postgres fits concurrent stock/order updates |
| Zod | Runtime validation at the HTTP boundary for order create/pay/settings payloads |
| Vitest + Supertest | Fast unit/API tests without a heavy Jest setup |
| React + Vite + Tailwind | Fast local UI; Tailwind for consistent layout without a heavy design system |
| SWR + Zustand | SWR for server state with polling (orders/outbox); Zustand for cart/session/UI settings |

### Architecture shape

- **Routes → controllers → services → domain** keeps HTTP concerns separate from pricing/state rules and persistence.
- **Pure domain modules** (`pricing`, `order-state`) are unit-tested without the database.
- **Transactional outbox** for confirmation emails: payment success and outbox insert happen in the same DB transaction so “paid but never emailed” is recoverable by workers.
- **In-process interval workers** for expiry and outbox locally. Claiming uses conditional updates so the same logic can later move to separate processes without redesigning the data model.
- **Runtime settings** (`GET`/`PATCH /api/settings`) let interviewers toggle email failure behaviour without restarting the server.

### Concurrency

Pay, refund, expiry, and outbox processing use `updateMany` (or equivalent claim) with status predicates. If `count !== 1`, the operation is treated as a lost race and handled idempotently. Stock restore on expiry/refund follows the same transactional discipline.

### Frontend UX decisions

- A customer must be selected before catalog actions, checkout, or order management.
- Orders list and actions are scoped to the selected customer.
- Payment simulation and outbox inspection live beside the order list so the happy path is easy to demo.

## Business assumptions

These fill gaps left intentionally incomplete in the brief:

1. **Payment window** is **10 minutes** from order creation (`PAYMENT_WINDOW_MS`).
2. **VAT** is **20% (GB)** and **23% (IE)**, stored as basis points (2000 / 2300), applied after line discounts.
3. **Discount coupons** are per-customer; expired coupons are rejected; category-scoped coupons only discount matching product categories (`null` category = all).
4. **Currency** comes from the customer’s `orderCurrency`; products without a price in that currency cannot be ordered.
5. **Stock** is decremented on create and restored on expiry or full refund. Products with `allowSellingWhenOutOfStock` may sell below zero stock (backorder).
6. **Failed payment** leaves the order pending and payable until expiry; only success confirms the order.
7. **Full refund only** (no partial refunds); confirmed + paid orders only.
8. **Email failure does not reverse payment** — outbox retries independently; payment remains paid.
9. **Customer email** is case-insensitive (`citext`) for lookup when creating orders.
10. **No authentication** in scope — the UI impersonates a selected seeded customer for demo/testing.
11. **Confirmation email** is the only outbox event type implemented (`order_confirmation_email`).

## Known limitations

- Single-process local deployment; workers are not horizontally scaled out of the box.
- Email sending is simulated; no provider integration, templates, or bounce handling.
- Payments are simulated request outcomes, not a real PSP (no webhooks, 3DS, or idempotency keys from a gateway).
- No authN/authZ, rate limiting, or audit trail beyond payment attempts / outbox rows.
- Order list filtering by customer is **UI-side**; the list API returns all orders (acceptable for the assessment demo size).
- Frontend has no automated tests; coverage is backend-focused.
- Expiry/outbox intervals are polling-based; production may prefer queue push + tighter SLOs.
- Runtime email settings are in-memory on the API process (reset on restart; not shared across multiple API instances without a shared store).
- Seed data and demo UX prioritise interviewer walkthrough over a full catalogue UX.

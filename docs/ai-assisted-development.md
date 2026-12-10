# 8.7 AI-Assisted Development

AI (Cursor) was used as a pair-programmer for planning, implementation, and documentation. Ownership of requirements judgement, architectural trade-offs, business assumptions, and final review stayed with me.

## How AI helped

| Phase          | Use                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Planning       | Break the brief into schema, domain, API, workers, tests, and UI; surface missing rules (payment window, VAT, email vs payment) |
| Implementation | Scaffold Express/Prisma pieces, domain pricing/state, workers, API tests, and the React demo UI                                 |
| Review         | Tighten concurrency paths, customer-scoped UX, and docs against the live codebase                                               |

## Representative prompts

Paraphrased and trimmed; not a full conversation history.

**Planning**

> Propose a minimal Node/TS + React + Postgres design for the Orders module. How should expiry and confirmation email work locally without a real queue?

**Domain + concurrency**

> Implement GB/IE VAT in basis points, category-scoped coupons, and a 10-minute payment window as pure functions. For pay/refund/expiry races, use conditional `updateMany` so only one writer wins.

**Outbox workers**

> Add interval workers for order expiry and a transactional email outbox with exponential backoff, max attempts, and simulated failure controllable from the UI.

**Frontend demo UX**

> Require a selected customer before catalog/checkout/order actions. Show only that customer’s orders. Add matching skeleton loaders for loading states.

## What I decided myself

- Payment window length, VAT rates, and coupon behaviour when the brief was silent
- Transactional outbox instead of sending email inside the pay request
- In-process workers for local simplicity, with claim semantics that still work if workers are split out later
- Customer must be selected before shop/checkout/order actions; orders list scoped to that customer
- No Docker locally; host Postgres only

AI accelerated drafting; those choices, the race handling, and verification via tests plus a manual demo walkthrough were mine to own in interview.

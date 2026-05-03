# Food Ordering System — DFD and Architecture Analysis

**Date:** 2026-05-03  
**Scope choice (confirmed):** Academic/demo MVP — mock or test-only payments; includes delivery/driver status flow.  
**Team (from course materials):** Sean Matthew Lee Narvaez, Sherwin P. Limosnero, Christian Jude N. Villaber.

**Related assets (workspace):** Diagram images under project `assets/` paths captured from Cursor workspace storage.

---

## 1. Purpose

This document synthesizes the provided **Context DFD (Level 0)**, **Level 1 DFD**, **3-tier architecture diagram**, and **short explanation** text into a single operational picture: how information moves, how layers map to software, and how to evolve toward a **secure, functioning MVP website** in this repository (`hci-lab`, Next.js App Router).

---

## 2. Level 0 — Context diagram

Central process **0.0 Food Ordering System** interacts with:

| External entity | Direction | Labeled flow | Interpretation |
|-----------------|-----------|--------------|----------------|
| Customer | → System | Order Request & Payment Details | Order intent + payment payload |
| System | → Customer | Order Confirmation & Receipt | Acknowledgment after acceptance |
| System | → Customer | Order Status Update | Progress notifications |
| System | → Kitchen | Order Details | Prep queue / ticket |
| Kitchen | → System | Order Ready | Prep complete signal |
| System | → Delivery Driver | Order Delivery Details | Fulfillment instructions |
| System | → Admin | Login, Reports, Configs | Admin-facing outputs (see §5.1) |

**Implied lifecycle:** Customer submits order → kitchen prepares → driver fulfills → customer receives status; admin consumes reporting/configuration surfaces.

---

## 3. Level 1 DFD

**Processes**

- **1.0 Processing of an Order** — Accepts order request & payment; coordinates downstream updates; communicates with Customer (receipt & status) and Kitchen (food order & status).
- **2.0 Update Sold Item File** — Persists sales history → **Database of Items Sold**.
- **3.0 Update Inventory File** — Updates stock → **Inventory Database**.
- **4.0 Management Report** — Reads both stores → **Report** to **Manager**.

**Naming note:** Level 0 uses **Admin**; Level 1 uses **Manager**. Treat as one staff/reporting role unless requirements split them.

**Flows not fully drawn**

- **Kitchen → 1.0 “Order Ready”** appears at Level 0 but is not explicit on Level 1; implementation should add an authenticated transition into order state from kitchen.

- **Delivery driver** appears in Level 0 and architecture diagram but **not** on Level 1 DFD; model driver interactions as part of **order orchestration** (assign, pickup, delivered).

---

## 4. Three-tier architecture diagram

**Presentation:** Web application — menu browsing, search, cart, checkout, order history; exchanges user requests for status updates.

**Application:** Web server / API gateway routing to:

1. User Service — auth, profile  
2. Menu Service — menu data, search  
3. Order Service — orchestration, validation, **state**  
4. Inventory Service — stock  
5. Payment Service — transactions  

**Data:** Relational database — users, orders, payments (conceptually).

**MVP alignment:** This repo can implement a **modular monolith** (named modules matching services) inside Next.js Route Handlers and `lib/backend/*`, backed initially by the existing **in-memory** `db` pattern or a later SQLite/Postgres migration—not five separate deployables on day one.

---

## 5. Cross-diagram gaps and resolutions

### 5.1 Admin “Login” arrow

Context diagram shows System → Admin for “Login, Reports, Configs.” Login is normally initiated by the admin. **Resolution:** Document as **admin session + dashboard payloads** (reports/config UI), not a literal one-way login channel.

### 5.2 Concurrency and integrity

Processes 2.0 and 3.0 follow 1.0; payment failure must not permanently reduce inventory or record false sales. **Resolution:** Single server-side **place-order** flow: validate cart → **simulate payment** (demo) → atomic inventory decrement (or reservation) → persist order → append sales record → emit events/status.

### 5.3 PCI and payment scope

“Payment Details” at DFD boundaries implies **never store raw card data** on app servers. **Demo MVP:** use provider test mode or a server-side “paid_simulated” flag with audit fields only.

---

## 6. Mapping to `hci-lab` (current codebase)

Observed patterns relevant to a food-ordering MVP:

- **API envelope:** `ok` / `fail` in [`lib/backend/http.ts`](../../../lib/backend/http.ts).
- **Auth:** Header `x-gdc-auth` as `userId.<hmac>` validated against `GDC_API_AUTH_SECRET`; `requireUser` / `requireAdmin` in [`lib/backend/auth.ts`](../../../lib/backend/auth.ts).
- **Persistence:** In-memory [`lib/backend/store.ts`](../../../lib/backend/store.ts) — extend with menu/order entities or introduce a dedicated module later.
- **Middleware:** Rate limiting on `/api/*` ([`middleware.ts`](../../../middleware.ts)).
- **Testing:** No `test` script or `tests/` tree in root `package.json` yet; an implementation plan should add Vitest/Playwright per project rules before feature code ships.

---

## 7. Secure MVP build principles

| Area | Guidance |
|------|----------|
| Transport | HTTPS in deployed environments |
| Payments | Hosted checkout or PSP tokens; demo = test keys or simulated capture only |
| Authorization | Role checks on kitchen, driver, admin routes; prevent IDOR on orders |
| Validation | Schema validation at Route Handler boundary (e.g. Zod) |
| Pricing | Recompute totals server-side from catalog |
| Secrets | Environment variables only; validate presence at startup for prod |
| Abuse | Rate limits (already on `/api/*`) + sensible caps on checkout retries |

---

## 8. Integration risks (demo + Route Handlers)

1. **Multi-instance / serverless:** In-memory state is not shared across instances; acceptable for local demo, not for scaled deploy without external store.
2. **Concurrency:** Overselling without atomic inventory updates or transactions.
3. **Payment seam:** Moving from mock to real PSP requires webhooks, idempotency, and status reconciliation.
4. **Real-time status:** Long polling vs SSE/WebSockets—pick one explicitly for MVP.
5. **SQLite/filesystem:** If adopted, Node runtime and writable paths must match hosting.

---

## 9. Suggested improvements (beyond diagrams)

1. **Explicit order state machine** — e.g. `submitted → paid → preparing → ready → out_for_delivery → delivered` (+ `cancelled` with rules).
2. **Audit trail** — `order_events` for debugging and customer-visible history.
3. **Reporting** — SQL joins over sales + inventory snapshots; optional aggregates later.
4. **hci-lab consistency** — Reuse existing HTTP/auth/store patterns before introducing new frameworks.

---

## 10. Open clarifications

1. Customer auth model beyond demo headers (OAuth vs email/password)?  
2. Driver assignment: manual (admin) vs automatic for MVP?  
3. Currency/tax rules (single currency assumed)?  
4. Status updates: polling interval vs push?

---

## 11. Next step

Implementation plan: [`docs/superpowers/plans/2026-05-03-food-ordering-demo-mvp-plan.md`](../plans/2026-05-03-food-ordering-demo-mvp-plan.md).

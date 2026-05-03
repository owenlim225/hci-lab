# Food Ordering Demo MVP Implementation Plan

> **For agentic workers:** Implement task-by-task; steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a demo-grade food ordering experience in `hci-lab`: mock/test payments, menu + cart + checkout, order status including kitchen and delivery stages, staff reporting basics—aligned with existing Next.js Route Handlers and `lib/backend` patterns.

**Architecture:** Extend the current **modular monolith**: types + in-memory `db` (or optional SQLite later), Route Handlers under `app/api/*`, dashboard-style pages under `app/` for customer/kitchen/driver/admin prototypes. Reuse `ok`/`fail`, `requireUser`/`requireAdmin`, and envelope errors. Do **not** deploy five separate microservices for MVP; mirror service **boundaries** in folder/module names only.

**Tech stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind 4, existing `x-gdc-auth` demo auth. Add Vitest + Playwright when implementing tests (currently absent from `package.json`).

---

## File map (planned)

| Area | Create / touch |
|------|----------------|
| Types | `lib/backend/types.ts` — `MenuItem`, `Order`, `OrderLine`, `OrderStatus`, `PaymentSimulation` |
| Store | `lib/backend/store.ts` — seed menu; CRUD orders; inventory helpers |
| Domain | `lib/backend/food-order-service.ts` — place order, transitions (kitchen ready, driver picked up/delivered), reporting queries |
| Public API | `app/api/public/menu/route.ts`, `app/api/public/orders/route.ts` (POST place order — auth as needed) |
| Authenticated API | `app/api/orders/[id]/route.ts`, `app/api/kitchen/orders/route.ts`, `app/api/driver/orders/route.ts`, `app/api/admin/reports/route.ts` |
| UI | `app/food/page.tsx` (customer), optional `app/food/kitchen/page.tsx`, `app/food/driver/page.tsx`, `app/food/admin/page.tsx` |
| Tests | `vitest.config.ts`, `tests/**/*.test.ts`, Playwright for critical path |

---

### Task 1: Test harness baseline

**Files:**

- Create: `vitest.config.ts`, `tests/setup.ts` (if needed)
- Modify: [`package.json`](../../../package.json) — `test` script, devDependencies

- [ ] Add Vitest (+ React Testing Library only if component tests required).
- [ ] Add minimal passing test (e.g. pure helper or HTTP envelope assertion).
- [ ] Run `npm run test` locally.

---

### Task 2: Domain types and in-memory seed data

**Files:**

- Modify: [`lib/backend/types.ts`](../../../lib/backend/types.ts)
- Modify: [`lib/backend/store.ts`](../../../lib/backend/store.ts)

- [ ] Define immutable-friendly types for menu, inventory counts, orders, order lines, statuses including delivery-related states.
- [ ] Seed a small menu and initial inventory in memory.
- [ ] Unit test: creating an order draft does not mutate catalog without commit (if applicable).

---

### Task 3: Food order service (core logic)

**Files:**

- Create: `lib/backend/food-order-service.ts`
- Test: `tests/food-order-service.test.ts`

- [ ] Implement **placeOrder**: validate lines against menu; **server-side price** totals; simulate payment success/failure flag.
- [ ] On success: decrement inventory atomically (single-threaded in-memory OK for demo; document limitation).
- [ ] State transitions: `kitchenReady`, `assignDriver` (manual stub), `outForDelivery`, `delivered`; reject illegal transitions.
- [ ] **RED/GREEN:** Write failing tests for transitions and totals first.

---

### Task 4: Public and authenticated Route Handlers

**Files:**

- Create under `app/api/` as listed in file map
- Reuse [`lib/backend/http.ts`](../../../lib/backend/http.ts), [`lib/backend/auth.ts`](../../../lib/backend/auth.ts)

- [ ] `GET /api/public/menu` — list available items (respect stock > 0).
- [ ] `POST /api/orders` — `requireUser`; body validated; returns order id + initial status.
- [ ] `GET /api/orders/[id]` — ownership or admin/driver/kitchen role checks (extend auth with **roles** if only `member`/`admin` exist — use `admin` for kitchen/driver MVP or add `role` values in `User`).
- [ ] Kitchen/driver endpoints restricted by role or separate secrets for demo (document chosen approach).
- [ ] Integration tests: mock `NextRequest` headers with valid `x-gdc-auth`.

---

### Task 5: Customer UI

**Files:**

- Create: `app/food/page.tsx`, optional components under `components/food/`

- [ ] Menu list, cart state, checkout posts to API; display order id and polling status (simple `setInterval` acceptable for demo).

---

### Task 6: Kitchen and driver UIs (minimal)

**Files:**

- Create: `app/food/kitchen/page.tsx`, `app/food/driver/page.tsx`

- [ ] Lists orders by status; buttons call PATCH/POST transitions on backend.

---

### Task 7: Admin report stub

**Files:**

- Create: `app/food/admin/page.tsx`
- Create: `app/api/admin/food-reports/route.ts` — `requireAdmin`

- [ ] Aggregate sold quantities and inventory snapshot from store helpers.

---

### Task 8: E2E smoke (Playwright)

**Files:**

- Create: `playwright.config.ts`, `e2e/food-order.spec.ts`
- Modify: [`package.json`](../../../package.json)

- [ ] One journey: load menu → add item → checkout → see confirmation (use test user header or env-exposed demo token — **never commit secrets**).

---

### Task 9: Verification

- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] `npm run test` + Playwright against dev server in CI or local docs

---

## Out of scope for this MVP plan

- Real PSP webhooks and production PCI scope  
- Multi-tenant restaurants  
- Geo routing / maps  
- Horizontal scaling story for in-memory store  

---

## References

- Analysis spec: [`docs/superpowers/specs/2026-05-03-food-ordering-dfd-architecture-analysis.md`](../specs/2026-05-03-food-ordering-dfd-architecture-analysis.md)

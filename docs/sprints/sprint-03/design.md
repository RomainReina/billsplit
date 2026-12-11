---
gse:
  type: design
  sprint: 3
  branch: gse/sprint-03/integration
  traces:
    derives_from: [TASK-004, TASK-005, TASK-008]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-101, REQ-102, REQ-103]
    tested_by: []
    decided_by: [DEC-001, DEC-002, DEC-003, DEC-004, DEC-005, DEC-011, DEC-012, DEC-019]
  status: approved
  carried_from: 2
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Design — Sprint 3

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-02/design.md`. It carries **only the system-overview sections** (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices), updated in place because they describe the whole current system.
>
> **DES- decisions are NOT carried.** The sprint-2 decisions (DES-004, DES-005) stay in `docs/sprints/sprint-02/design.md`; sprint 1's DES-001..003 stay in `docs/sprints/sprint-01/`. This sprint's DESIGN will record its own DES- ids. The sprint-2 security-pass notes (`## Security Notes`) are deliberately **not** carried — they are per-sprint findings; the trust-model line below is retained because it lives inside the Architecture Overview.

## Architecture Overview

_Carried over from sprint 2. High-level description of the whole system architecture, updated as each sprint changes it._

One container, one Node process. The process serves the built React SPA (static) **and** a JSON API
(`/api/…`) with Express. Data lives in **SQLite via `node:sqlite`** under `DATA_DIR` (`/data` on the
server, `./data` on the laptop) — a single shared, authoritative list, no accounts. Layers:

- **Persistence** (`server/db.ts`) — the SQLite file and the tables/functions that read and write them; the expense cap is enforced here, atomically (count + insert in one `BEGIN IMMEDIATE` transaction, `PRAGMA busy_timeout`).
- **Domain services** (`server/`) — balance and settle-up computation (pure functions; `balances.ts` carries only type-only imports).
- **Validation** (`server/validation.ts`) — a pure boundary helper invoked by the API routes; it never touches the DB.
- **API** (`server/app.ts`) — the Express routes; the only place that touches the DB through the persistence layer; sets security headers (registered **before** the body parser) and the uniform error contract (fixed literals, bounded 4xx passthrough carrying status only).
- **Frontend SPA** (`src/`) — React pages; call the server **only** through `src/api.ts`.

**Trust model (explicit):** the app is **public and unauthenticated** (DEC-004) — every `/api/…` route is
reachable by any anonymous client. It runs on the course server over platform TLS. Residual risks are
accepted via DEC-004 (public access) and DEC-005 (rate limiting deferred, bounded by row caps + body limit).

## Component Diagram

_Carried over from sprint 2._

```
[React SPA (src/)] --HTTP/JSON--> [Express API (server/app.ts)]
                                        |
                                        +--> [Validation: typed + bounded]      (DES-003)
                                        +--> [Balances / Settle-up services]    (DES-001)
                                        v
                                  [Persistence (server/db.ts)] --> [SQLite file: DATA_DIR/billsplit.db]
                                  [Config/entry (server/index.ts)]: PORT, DATA_DIR, DB_FILE
```

## Interface Contracts

_Carried over from sprint 2._

### Interface: Members API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/members` → `200` `[{ id, name }]`
  - `POST /api/members` body `{ name }` → `201` `{ id, name }` · **Errors:** `400 {error}` (empty or > 60-char name); a 51st member is refused — **currently `409`**, to be aligned to the `400` capacity contract by TASK-016.
  - **Invariants:** names need not be unique; ids are stable and never reused.

### Interface: Expenses API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/expenses` → `200` `[{ id, description, amount_cents, payer_id, participant_ids[], created_at }]`
  - `POST /api/expenses` body `{ description, amount_cents, payer_id, participant_ids[] }` → `201` `{ id, … }`
  - **Errors:** `400 {error}` for any typed-validation failure **and for a capacity refusal** (the 5,001st expense); `413 {error}` for a body larger than the 102 400-byte configured limit; `415 {error}` for an unsupported request charset; any other 4xx → that status with `{"error":"request failed"}`; `500 {"error":"internal error"}` for an unexpected failure.
  - **Invariants:** `amount_cents` is a finite integer; every participant is a member; a repayment is payer = debtor, sole participant = creditor; the expense count never exceeds `MAX_EXPENSES` (5,000) — checked and inserted in one transaction.

### Interface: Balances API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/balances` → `200` `[{ member_id, name, balance_cents }]`
  - **Invariants:** the sum of `balance_cents` is exactly `0` **for a valid ledger** — i.e. every referenced `payer_id` and `participant_id` exists in `members`, guaranteed by the boundary validation and the foreign keys; each expense splits equally (integer cents, largest remainder, ties by member join order — DEC-001). The precondition is explicit (the sum can be non-zero with an unknown id, which `computeBalances` silently skips); the four enforcing layers are: no delete-member route · `PRAGMA foreign_keys = ON` · boundary validation · the TASK-008 member picker.
  - **Errors:** none expected for a valid store.

### Interface: Settle-up API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/settle-up` → `200` `[{ from_member_id, to_member_id, amount_cents }]`
  - **Invariants:** greedy — repeatedly the largest debtor pays the largest creditor (per REQ-003; balances from DES-001); all-zero balances → `[]`. **NOTE:** REQ-003's capability states the *exact* minimum (DEC-006); this contract text and REQ-003's acceptance criteria are still the greedy form and are realigned together by TASK-013.
  - **Errors:** none expected for a valid store.

## Data Model

_Carried over from sprint 2._

| Entity | Key Fields | Relationships |
|--------|-----------|---------------|
| `members` | `id` (PK), `name` (TEXT NOT NULL), `created_at` | 1 member has many expenses as payer; many participations |
| `expenses` | `id` (PK), `description` (TEXT NOT NULL), `amount_cents` (INTEGER NOT NULL), `payer_id` (FK members), `created_at` | many expenses belong to one payer |
| `expense_participants` | `expense_id` (FK), `member_id` (FK) | join table: an expense has ≥ 1 participants |

Money is stored in **integer cents** (DEC-001). Balances are **derived** from `expenses` + `expense_participants` (DES-001). FKs are enforced (`PRAGMA foreign_keys = ON`).

## Shared State

_Carried over from sprint 2._

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|-------------------|-----------|-----------|--------|
| `expense_ledger` (members + expenses) | API handlers (read/write), SPA (read via API) | single SQLite file under `DATA_DIR`; single writer (Express process) | one authoritative shared list visible from any browser; the SPA keeps no duplicate of it | REQ-004 |

## Technology Choices

_Carried over from sprint 2._

| Area | Choice | Rationale | Alternatives Considered |
|------|--------|-----------|------------------------|
| Frontend | React + Vite + TypeScript | course stack; reuse of CalcApp skills | Svelte, plain JS |
| Server | Node + Express | course stack; one process for SPA + API | Fastify, Flask |
| Persistence | `node:sqlite` (built into Node) | no native module; ARM64-safe; satisfies REQ-004/REQ-101 | Postgres (needs a second service), `localStorage` (fails REQ-004) |
| Money | integer cents (DEC-001) | exact sums, balances sum to 0 | floats |
| Tests | Vitest (API with supertest, pages with jsdom) | course stack; runs in the Docker build | Jest, pytest |

## Design Decisions

_Sprint-3 decisions (the front end). Earlier sprints' DES- stay in their own folders._

### DES-006 — The first page is one scrollable page with three stacked sections

- **Responsibility:** present the flat's data and let a flatmate add a member and an expense.
- **Structure:** a single route (`/`, `src/App.tsx`) rendering three sections in order — **Members** (list + add-member form), **Add expense** (form), **Balances** (list). No router, no separate views.
- **Why:** the three screens named in advisor ticket #4 map onto one page; the demo reads top-to-bottom and the balances update in place. Resolves OQ-006.
- **Dependencies:** the Members / Expenses / Balances APIs (read-only contracts above).
- **Security controls (RVW-1201/1202/1203):**
  - every ledger field (member names, expense descriptions, balance names) **and** every API `{error}` message is rendered as a **React text node**; `dangerouslySetInnerHTML` / `innerHTML` is forbidden for any API- or user-originated value (REQ-007 AC6). A regression TST (render a `<script>`-bearing name) is added at `/gse:tests`.
  - styles come from the **served CSS file** only — no inline `style={{…}}` attributes or inline event handlers — so the page renders under the server CSP (`default-src 'self'`); the CSP must **not** be loosened for the UI.
  - a one-line **demo-data warning** sits next to the member-name and description inputs (DEC-004: fictitious demo data only — the store is public).
- **Requirements:** REQ-007, REQ-005, REQ-001, REQ-002.
- **Decision:** DEC-019.

### DES-007 — The page reaches the server only through `src/api.ts`

- **Contract:** `src/api.ts` gains typed functions — `fetchMembers`, `addMember`, `fetchExpenses`, `addExpense`, `fetchBalances` — each returning the API's shape; components never call `fetch` directly.
- **Why:** keeps the SPA bound to one boundary (the carried architecture rule) and makes the page testable with `src/api.ts` mocked, as `tests/App.test.tsx` already does.
- **Requirements:** REQ-007.
- **Errors:** each function surfaces the API's `{error}` message (REQ-007 AC5); transport-level failures stay the function's concern, not the components'.

### DES-008 — After a mutation the page re-reads from the server (no local ledger)

- **Behaviour:** adding a member or an expense re-fetches the affected data (`members` and/or `balances`) from the API; the page keeps no long-lived duplicate of the ledger in component state beyond the last fetch.
- **Why:** one authoritative shared list (REQ-004, `## Shared State`); with a single user the re-fetch is cheap and makes the balances sum (0.00) always reflect the server.
- **Requirements:** REQ-007, REQ-004, REQ-002.

## Security Notes

_Design-layer security pass (Step 5.5, security-auditor, 2026-12-11): RVW-1201..1203 — 0 HIGH / 1 MEDIUM / 2 LOW. The trust boundary is unchanged; DEC-019 adds no new dependency, secret, or client-side persistence._

- **RVW-1201 (MEDIUM, resolved):** the sprint-2 output-encoding control (ledger fields rendered as text nodes; `dangerouslySetInnerHTML` forbidden) was not carried, yet sprint 3 introduces the first DOM sink. **Amended into DES-006** (security controls) + a REQ-007 AC6 regression TST at `/gse:tests`.
- **RVW-1202 (LOW, resolved):** DEC-004's demo-data obligation (fictitious data only, and a one-line warning beside the inputs) restated in DES-006.
- **RVW-1203 (LOW, resolved):** DES-006 keeps styles in the served CSS file so the page renders under the existing server CSP; the CSP must not be loosened for the UI.

## Open Questions

_Only `status: pending` design questions are carried to the next sprint._

OQ-006 (page look/layout) was raised at REQS (REQ-007) and is **resolved here at DESIGN** — see DES-006 / DEC-019. No design question remains pending.

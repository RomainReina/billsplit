---
gse:
  type: design
  sprint: 6
  branch: gse/sprint-06/integration
  traces:
    derives_from: [PLN-005, PLN-006]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-101, REQ-102, REQ-103]
    tested_by: [TST-053, TST-053b, TST-054, TST-055, TST-056]
    decided_by: [DEC-026]
  status: approved
  carried_from: 5
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Design — Sprint 6 (carried over)

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-05/design.md`. It carries **only the system-overview sections** (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices), updated in place because they describe the whole current system.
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
                                        +--> [Balances (balances.ts) / Settle-up (settle-up.ts)]    (DES-001, DES-010)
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
  - `GET /api/expenses` → `200` `[{ id, description, amount_cents, payer_id, participant_ids[], created_at, shares: [{ member_id, share_cents }] }]` — the `shares` field is **DES-009 / DEC-021 (REQ-008)**, computed by `splitExpense()`. The **POST** response does NOT carry `shares`.
  - `POST /api/expenses` body `{ description, amount_cents, payer_id, participant_ids[] }` → `201` `{ id, … }` (no `shares`)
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
  - **Invariants:** the **exact minimum** number of transfers when **≤ 8 members have a non-zero balance** (the exact branch, DEC-023), and a **bounded greedy fallback** beyond (largest debtor pays largest creditor; `≤ debtors + creditors − 1` payments). Balances come from DES-001. The output is **deterministic**: among all minimum solutions, the one whose payment list sorted by `(from_member_id, to_member_id)` is lexicographically smallest is shown, and the list is emitted in that order (DES-010, DEC-024). All-zero balances → `[]`.
  - **Errors:** none expected for a valid store; an unexpected internal failure (e.g. a `settleUp` precondition violation, RVW-1601) reaches the shared handler → `500 {"error":"internal error"}` (REQ-006 AC3).
  - **Superseded text:** the pre-sprint-5 contract said "greedy … (per REQ-003)" and carried a NOTE that REQ-003's capability contradicted it (DEC-006). That contradiction is resolved by DEC-023; the greedy rule now survives only as the `> 8` fallback.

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

_This sprint's DES- decisions. Earlier sprints' DES- stay in their own sprint folders._

### DES-011 — The page gains a fifth section (Settle-up), and the client reads it through `api.ts`

- **Sprint:** 6
- **Traces:** derives_from: [REQ-007, DES-010, DEC-024, DEC-022] · implements: [REQ-007] · decided_by: [DEC-026]
- **Context:** REQ-007 AC8 (the Settle-up button + list). The settle-up **engine** exists (DES-010, `GET /api/settle-up`); this decides how the page **consumes** it. DEC-022 fixed the page at four sections (Members, Add expense, Expenses, Balances).
- **Component:** the page's **fifth section**, "Settle-up", below Balances. It fetches on a **button click** (the user's choice) via a new client call `src/api.ts::settleUp(): Promise<Payment[]>` (a typed `{from_member_id, to_member_id, amount_cents}`), then renders **one line per payment** — the `member_id`s resolved to names from the members the page already loads — **in the order the endpoint returns** (DEC-024).
- **States:** not-yet-clicked (button only); shown, non-empty (the payment list); shown, empty ("Nothing to settle up."); error (the API's message, no crash — the REQ-006 pattern the page already uses).
- **Security (design pass):** the section renders **member names** (user-supplied) and amounts from `GET /api/settle-up` — React escapes text by default, so the list is rendered as text (**REQ-007 AC6**), no `dangerouslySetInnerHTML`; no new input path (the button sends no data); the endpoint is a read of server-derived balances. No new threat surface.
- **Deliberate limitation:** the list reflects the balances **at click time**; adding an expense afterwards requires a second click (the button refreshes). This is the trade-off of a click-to-fetch button over an always-on section.
- **Reversibility:** Low cost — a UI section and one client function; no API/schema change (the endpoint is unchanged).
- **Review trigger:** if the page grows a router or a second settle-up view.
- **Status:** accepted
- **Note:** this makes the page **five** sections — amending DEC-022's "four" (DEC-026).

## Open Questions

_Only `status: pending` design questions are carried to the next sprint._

_None pending._


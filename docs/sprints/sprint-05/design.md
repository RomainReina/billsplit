---
gse:
  type: design
  sprint: 5
  branch: gse/sprint-05/integration
  traces:
    derives_from: [PLN-005]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-101, REQ-102, REQ-103]
    tested_by: [TST-053, TST-053b, TST-054, TST-055, TST-056]
    decided_by: [DEC-023, DEC-024]
  status: approved
  carried_from: 4
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Design — Sprint 5

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-04/design.md`. It carries **only the system-overview sections** (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices), updated in place because they describe the whole current system.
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

_This sprint's DES- decisions. Earlier sprints' DES- stay in their own sprint folders (DES-001..003 in sprint 1, DES-004..005 in sprint 2, DES-006..008 in sprint 3, DES-009 in sprint 4)._

### DES-010 — Settle-up: an exact minimum (≤ 8 non-zero balances), a deterministic tie-break, a bounded fallback beyond

- **Sprint:** 5
- **Traces:** derives_from: [REQ-003, DEC-023, OQ-008] · implements: [REQ-003, REQ-102] · decided_by: [DEC-023, DEC-024]
- **Context:** TASK-013 re-took the settle-up rule (DEC-023: exact minimum when ≤ 8 members have a non-zero balance, greedy fallback beyond). This decision fixes the component, the algorithm and the determinism the rule needs — the design-side half of the advisor ticket #1.
- **Component:** a pure module `server/settle-up.ts`, beside `server/balances.ts` (type-only imports, no HTTP). Exports `settleUp(balances): Payment[]` where `Payment = { from_member_id, to_member_id, amount_cents }`. The route `GET /api/settle-up` in `server/app.ts` calls it — one money rule with the balances (DES-001).
- **Algorithm:**
  - **Branch guard (computed once, RVW-1602):** `countNonZero(balances)` selects the branch from a single `N = 8` module constant *before* any solver runs — the exact solver is never handed more than 8 items. This is the load-bearing cost bound (DEC-023), so it is named and testable, not implicit.
  - **Exact branch — ≤ 8 non-zero balances:** minimum transfers = `n − (max number of disjoint groups of non-zero balances each summing to 0)`; computed by a bounded search (memoised/DP) over at most 8 items (≤ 2⁸ = 256 combinations), which keeps the cost well inside REQ-102.
  - **Fallback branch — > 8 non-zero balances:** greedy — repeatedly the largest debtor pays the largest creditor; guaranteed `≤ debtors + creditors − 1` payments. (REQ-003 AC6.)
  - **Determinism (OQ-008 → DEC-024, narrowed at sprint-5 FIX — RVW-1610):** among the minimum-transfer partitions the solver **enumerates** (zero-sum groups, settled greedily within each), choose the one whose payment list, sorted by `(from_member_id, to_member_id)`, is lexicographically smallest; emit the list in that order. The fallback output is sorted the same way. *(The original "among all minimum solutions" wording was false of `exactSettle`, which enumerates partitions and does not generate every within-group split; see DEC-024's amendment and TST-053c, which pins the enumerated-partition behaviour.)*
- **Invariants:** every payment is creditor-ward and strictly positive; after applying the payments every balance is 0; all-zero balances → `[]`; the output is deterministic for a given ledger.
- **Precondition & termination (RVW-1601, reworded at sprint-5 FIX — RVW-1622):** `settleUp` requires `sum(balances) === 0` (all ids known). That property is guaranteed **upstream** — by the DES-003 boundary validation and the foreign keys, **not by `settleUp` itself** (RVW-1004 records that `computeBalances` silently skips an unknown id, so a ledger referencing a non-member is non-zero but the claim of "a valid ledger" is conditional). On a violated precondition, `settleUp` must **fail bounded, not loop**: assert the sum at entry and, on violation, throw an error the shared handler maps to `500 {"error":"internal error"}` (REQ-006 AC3); in the greedy branch, bound the loop to `debtors + creditors` iterations. A non-terminating loop on the single shared container would be a whole-service availability loss — so termination is a stated contract, with a unit test feeding an unbalanced input that asserts a bounded failure, not a hang.
- **Reversibility:** Low cost — `N = 8` is a module constant and the module is pure (no schema, no route contract change needed to retune it).
- **Review trigger:** if a flat routinely exceeds 8 non-zero balances (fallback dominates) or REQ-102 tightens — re-evaluate N or the search bound.
- **Status:** accepted

## Security Notes

_Design-layer security pass (Step 5.5, security-auditor, sprint 5). Findings: **0 HIGH / 1 MEDIUM / 1 LOW**, both resolved in-activity. The trust model (public, no-accounts shared list) is accepted by DEC-004 and not re-litigated; DES-010 introduces no new input boundary, no new dependency and no new information exposure._

- **RVW-1601 [MEDIUM] — `settleUp` precondition & bounded termination.** Resolved by amending DES-010 (Precondition & termination bullet): `sum(balances) === 0` is a stated precondition, and a violation must fail *bounded* (typed error → `500`, REQ-006 AC3), never loop; the greedy branch is bounded to `debtors + creditors` iterations. A hang on the single shared container would be a whole-service availability loss. Verified at TESTS by a unit test feeding an unbalanced input.
- **RVW-1602 [LOW] — the ≤ 8 branch guard is the load-bearing cost bound.** Resolved: DES-010 names `countNonZero` + the `N = 8` constant as a single pre-solver guard, and TESTS asserts 9 non-zero balances take the fallback and that the exact solver never receives > 8 items (guards against a silent `N` bump or counting members instead of non-zero balances).

## Open Questions

_Only `status: pending` design questions are carried to the next sprint._

_None pending._

## Inform-tier Decisions

_Autonomous design choices made this activity (P7 Inform tier) — accepted as-is at the DESIGN closure Gate, not escalated._

- The settle-up algorithm lives in a **new pure module `server/settle-up.ts`** (beside `balances.ts`) rather than being folded into `balances.ts` — mirrors the existing one-responsibility-per-module pattern.
- The exact branch is expressed as **`n − (max disjoint zero-sum groups)`** and implemented as a **bounded memoised search** over ≤ 8 items, rather than an exhaustive permutation search.
- `N = 8` is a **module constant** (the method-switch threshold), not a member cap — REQ-005's 50-member cap is untouched.
- Both branches emit payments **sorted by `(from_member_id, to_member_id)`** (the ordering DEC-024's tie-break needs).
- The superseded "greedy" contract text was **kept in place with a "Superseded text" note** rather than deleted — preserves the audit trail (P6).
- The component diagram now **names `settle-up.ts`** alongside `balances.ts`.

---
gse:
  type: design
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [TASK-004, TASK-005]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-101, REQ-102]
    tested_by: [TST-025, TST-026, TST-027, TST-028, TST-029, TST-030, TST-031]
    decided_by: [DEC-001, DEC-002, DEC-003, DEC-004, DEC-005, DEC-011, DEC-012]
  status: approved
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Design — Sprint 2

## Architecture Overview

One container, one Node process. The process serves the built React SPA (static) **and** a JSON API
(`/api/…`) with Express. Data lives in **SQLite via `node:sqlite`** under `DATA_DIR` (`/data` on the
server, `./data` on the laptop) — a single shared, authoritative list, no accounts. Three layers:

- **Persistence** (`server/db.ts`) — the SQLite file and the tables/functions that read and write them.
- **Domain services** (`server/`) — balance and settle-up computation (pure functions).
- **Validation** (`server/validation.ts`) — a pure boundary helper invoked by the API routes (DES-003); it never touches the DB.
- **API** (`server/app.ts`) — the Express routes; the only place that touches the DB through the persistence layer; sets security headers and the uniform error contract.
- **Frontend SPA** (`src/`) — React pages; call the server **only** through `src/api.ts`.

**Trust model (explicit):** the app is **public and unauthenticated** (DEC-004) — every `/api/…` route is
reachable by any anonymous client. It runs on the course server over platform TLS. See `## Security Notes`.

## Design Decisions

> **Per-sprint ownership.** DES-001..003 were taken in sprint 1; they are carried here because the system overview below references them (they arrived via the compound Step 4.5 seeding). Sprint 2's own decisions are **DES-004** and **DES-005**. Earlier sprints' DES- stay in their own sprint folder.

### DES-001 — Balances are derived from the expense ledger, not stored

- **Context:** REQ-002/REQ-003 need each member's net balance and a settle-up; keeping a stored balance risks drift.
- **Options Considered:**
  1. Derive balances on read from the expenses — single source of truth; recomputed each request (cheap at this scale).
  2. Store a running balance per member and update on every expense — faster reads, but mutable state that can drift and needs repair.
- **Decision:** Derive balances from the expense list on read.
- **Rationale:** one source of truth; the "sum to 0.00" invariant (REQ-002) holds by construction; simplest to test.
- **Trade-offs:** recomputation on each `GET /api/balances`; acceptable at the REQ-102 target (≤ 1,000 expenses, p95 < 300 ms). Because the API is unauthenticated, recompute cost is also a DoS surface — bounded by row caps + body limit (see `## Security Notes`; DEC-005).
- **Implements:** REQ-002, REQ-003
- **Status:** accepted

### DES-002 — One process serves the SPA and the API; SQLite under DATA_DIR

- **Context:** REQ-004 (persist across reload/browsers) and REQ-101 (one container, ARM64, ≤ 512 MB).
- **Options Considered:**
  1. Single Node process + embedded SQLite under `DATA_DIR` — one container, no second service, data survives redeploy.
  2. Static SPA + `localStorage` — simplest, but data is per-browser (fails REQ-004's "another browser").
  3. A separate database service — violates the one-container deploy rule.
- **Decision:** Option 1 — Express + `node:sqlite`, data at `DATA_DIR/<app>.db`.
- **Rationale:** satisfies both the persistence and the deployment requirements with no external service; `node:sqlite` is built into Node (no native module).
- **Contracts (hardening, from the design security pass):** all SQL uses **bound parameters** — no string-built `IN (…)` lists; `PRAGMA foreign_keys = ON` so the declared FKs are enforced; the participant set is validated against existing members **first**, then inserted row-by-row **in one transaction** (REQ-004 AC3). The DB file is created under `DATA_DIR` with restrictive permissions.
- **Trade-offs:** single writer; concurrent writes are safe appends, concurrent edits out of scope (REQ-004 AC3).
- **Implements:** REQ-004, REQ-101
- **Status:** accepted

### DES-003 — All input validation at the API boundary

- **Context:** REQ-001/REQ-005 require specific refusals (amount bounds, unknown payer, zero participants).
- **Options Considered:**
  1. Validate once at the API boundary (`server/app.ts`) before calling the service — one rule set, uniform `400 {error}`.
  2. Validate in the domain service only — keeps routes thin, but validation errors travel as exceptions.
- **Decision:** Option 1 — validate at the API boundary, returning `400` with `{ "error": "<safe message>" }`.
- **Implementation note:** the rule set lives in a pure `server/validation.ts` helper invoked by the routes; it takes the member-id set as input (no DB access), so it stays testable in isolation (RVW-215/302).
- **Typed schema contract (hardening):** since this layer is the *only* validation (the domain trusts its input), it is exhaustive:
  - `amount_cents` must be a **finite integer number** (`typeof === "number" && Number.isInteger`), `1..100000000`; reject strings, floats, `null`, `Infinity`/`NaN`.
  - `description` must be a string, non-empty, ≤ 200 chars; `name` non-empty, ≤ 60 chars.
  - `payer_id` must be an existing member; `participant_ids` must be a **non-empty array** of **unique, existing** member ids, length ≤ number of members.
  - Each endpoint **allow-lists** its accepted fields (no `...req.body` spread; `id`/`created_at` are never client-settable).
  - **Uniform error contract:** known validation failures → `400 {error}` with a safe, user-independent message (never echo raw input); **any unexpected failure → `500 {"error":"internal error"}`**, full detail to server-side logs only (no paths, no SQL, no stack in the response). *Extended in sprint 2 by **DES-004**: an oversized request body → `413 {error}`, and a bounded-cap refusal counts as a known refusal → `400`.*
- **Rationale:** single, testable rule set; matches the starter's convention; the domain layer can assume valid input.
- **Trade-offs:** the service is trusted internally; a second caller would need to validate too (none planned).
- **Implements:** REQ-001, REQ-005
- **Status:** accepted

### DES-004 — The error contract gains an explicit 413 path; a capacity refusal stays 400

- **Context:** REQ-006 (added in sprint 2) requires the API to report a malformed body as `400` and an oversized body as `413`, and never to disguise a client mistake as `500`. DES-003 named only `400` and `500`. Advisor ticket #3 (DEC-010) found a malformed and a 200 KB body both answering `500` on `main`. OQ-003.
- **Options Considered:**
  1. Add the `413` path and keep the capacity refusal (REQ-001 AC5) at `400` — the contract stays "known, safe, client-visible refusal" vs "unexpected failure", plus one explicit size path.
  2. Add `413` and give the capacity refusal its own semantic code (`409` / `422` / `507`) — more precise for machines, a third branch to keep aligned across design, tests and code.
  3. Keep two paths and express an oversized body as `500` — rejected: exactly the defect REQ-006 was written to remove.
- **Decision:** Option 1 — the error handler passes through an error **only when it carries an integer status in `[400, 500)`**, and maps everything else to the canonical `500`. The capacity refusal is a known refusal and returns `400 {error}`.
- **Hardening (Step 5.5 security pass — RVW-501/502/503):**
  - **The passthrough carries the status only, never the upstream message.** Each path returns a *fixed* generic message: malformed body → `400 {"error":"invalid JSON body"}`; oversized body → `413 {"error":"request body too large"}`; unsupported charset → `415 {"error":"unsupported content type"}`; capacity → `400 {"error":"<safe capacity message>"}`; any other 4xx → the same status with `{"error":"request failed"}`; anything else → `500 {"error":"internal error"}`. Reason: `body-parser`'s parse error embeds a fragment of the offending input, so echoing `err.message` on the 400 path would reflect raw client bytes back into the response — a direct breach of REQ-006 AC4. **The 415 path and the generic 4xx fallback are REACHABLE** (RVW-804: `Content-Type: application/json; charset=iso-8859-1` raises 415); the earlier "no public request path reaches it" claim was false and is struck. Both are pinned in the contract below and by `tests/fix-regressions.test.ts`.
  - **The range guard is explicit:** pass through only when `Number.isInteger(status) && status >= 400 && status < 500`; otherwise fall to the canonical `500`. Without it the passthrough is *fail-open*: a truthy `err.status` on a future 5xx-typed error would leak its internal message, and a non-integer status would make `res.status(...)` throw *inside* the error handler (double fault).
  - **Logging is a minimal structured record:** `{timestamp, method, path, status, errorName}` — never the raw error object and never `err.body`. `body-parser` attaches the raw request body to parse errors, so the current `console.error(error)` writes up to 100 KB of attacker-supplied content per request; M6 forbids request-body logging, and the same path is a log-growth vector that DEC-005's row caps do not bound.
  - **Verification seam (DEC-014):** no public request path can produce a 5xx-typed or out-of-range error, so the error-handler middleware is **exported** from `server/app.ts` and the tests that need a fabricated error invoke it directly (TST-028/029/031); the persistence module is mocked for TST-030. Without the seam those tests would pass vacuously — which is why they are `unit`, not `integration`.
- **Rationale:** every client-visible failure path becomes explicit while the contract stays small enough to hold in one's head; the SPA renders the `{error}` message and has no use for a capacity-specific code.
- **Trade-offs:** `400` conflates "you sent nonsense" with "the store is full" — distinguishable only by message; accepted deliberately (see DEC-011's excluded alternative).
- **Implements:** REQ-006, REQ-001
- **Status:** accepted

### DES-005 — The expense cap is enforced inside the write transaction

- **Context:** REQ-001 AC5 requires the 5,001st expense to be refused with nothing stored; REQ-004 AC3 requires two near-simultaneous appends both to succeed. Advisor ticket #2 (DEC-009) found `MAX_EXPENSES = 5_000` declared in `server/db.ts` but never used. OQ-005.
- **Options Considered:**
  1. Count and insert inside one write transaction (`BEGIN IMMEDIATE` … `COMMIT`) — the cap holds by construction.
  2. Keep a plain count-then-insert and document the assumption (single process, synchronous `DatabaseSync`, no `await` between the steps) with a review trigger — nothing breaks today; the guarantee is implicit.
  3. Accept a bounded overshoot under concurrency — rejected: it would require reopening REQ-001 AC5, an approved acceptance criterion.
- **Decision:** Option 1. The cap check moves *out of the route and into* `addExpense` (the persistence write path), inside the same transaction as the insert; `addExpense` signals a capacity refusal through a **typed sentinel** and the API layer maps **only that sentinel** to `400 {error}` (DES-004).
- **Hardening (Step 5.5 security pass — RVW-505/506):**
  - **A typed sentinel, not "it threw".** The discriminator is an explicit error type (a dedicated `CapacityError`, matched by `instanceof`/`name`). Every other throw — `SQLITE_BUSY`, `SQLITE_FULL`, an FK/CHECK violation, a programming error — maps to the canonical `500`. Without this, REQ-006's pressure to avoid 500s would *invert* the sprint-1 defect: a server fault reported to the client as a client mistake.
  - **`PRAGMA busy_timeout`.** Set `PRAGMA busy_timeout = 5000` (and consider WAL) alongside `BEGIN IMMEDIATE`, so the multi-writer scenario DEC-012 anticipates degrades to a short wait instead of an immediate `SQLITE_BUSY`. Without it, DEC-012's stated guarantee ("both appends succeed") does not hold under contention.
- **Rationale:** the guarantee stops depending on "the handler happens to have no `await` between two lines" — an unstated fact that a later refactor could silently invalidate. It is the same principle as REQ-006: don't let a 5,001st expense *look* accepted.
- **Trade-offs:** the write path takes the SQLite write lock at transaction start (`BEGIN IMMEDIATE`), a negligible serialization for a single-writer process; the cap becomes a persistence concern rather than an input-validation one, which keeps DES-003's boundary rule intact (capacity is store state, not input validity). Note the asymmetry with the **member** cap, which is *not* transactional — see `## Security Notes` and TASK-016.
- **Implements:** REQ-001, REQ-004
- **Status:** accepted

## Component Diagram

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

### Interface: Members API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/members` → `200` `[{ id, name }]`
  - `POST /api/members` body `{ name }` → `201` `{ id, name }` · **Errors:** `400 {error}` (empty or > 60-char name); a 51st member is refused — **currently `409`**, to be aligned to the `400` capacity contract by TASK-016 (see `## Security Notes`).
  - **Invariants:** names need not be unique; ids are stable and never reused.

### Interface: Expenses API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/expenses` → `200` `[{ id, description, amount_cents, payer_id, participant_ids[], created_at }]`
  - `POST /api/expenses` body `{ description, amount_cents, payer_id, participant_ids[] }` → `201` `{ id, … }`
  - **Errors:** `400 {error}` for any typed-validation failure (see DES-003) **and for a capacity refusal** (the 5,001st expense, DES-005); `413 {error}` for a body larger than the 102 400-byte configured limit (DES-004, pinned by `express.json({ limit: "100kb" })`); `415 {error}` for an unsupported request charset (DES-004, RVW-804); any other 4xx → that status with `{"error":"request failed"}`; `500 {"error":"internal error"}` for an unexpected failure.
  - **Invariants:** `amount_cents` is a finite integer; every participant is a member; a repayment is payer = debtor, sole participant = creditor; the expense count never exceeds `MAX_EXPENSES` (5,000) — checked and inserted in one transaction (DES-005).

### Interface: Balances API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/balances` → `200` `[{ member_id, name, balance_cents }]`
  - **Invariants:** the sum of `balance_cents` is exactly `0` **for a valid ledger** — i.e. every referenced `payer_id` and `participant_id` exists in `members`, guaranteed by the DES-003 boundary validation and the foreign keys; each expense splits equally (integer cents, largest remainder, ties by member join order — DEC-001). *(RVW-1004: this was previously stated unconditionally — "by construction" — while `computeBalances` silently skips an unknown id, so the sum can be non-zero with nothing erroring. The precondition is now explicit, and the four layers that enforce it are: no delete-member route · `PRAGMA foreign_keys = ON` · DES-003 validation · the TASK-008 member picker.)*
  - **Errors:** none expected for a valid store.

### Interface: Settle-up API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/settle-up` → `200` `[{ from_member_id, to_member_id, amount_cents }]`
  - **Invariants:** greedy — repeatedly the largest debtor pays the largest creditor (per REQ-003; balances from DES-001); all-zero balances → `[]`.
  - **Errors:** none expected for a valid store.

## Data Model

| Entity | Key Fields | Relationships |
|--------|-----------|---------------|
| `members` | `id` (PK), `name` (TEXT NOT NULL), `created_at` | 1 member has many expenses as payer; many participations |
| `expenses` | `id` (PK), `description` (TEXT NOT NULL), `amount_cents` (INTEGER NOT NULL), `payer_id` (FK members), `created_at` | many expenses belong to one payer |
| `expense_participants` | `expense_id` (FK), `member_id` (FK) | join table: an expense has ≥ 1 participants |

Money is stored in **integer cents** (DEC-001). Balances are **derived** from `expenses` + `expense_participants` (DES-001). FKs are enforced (`PRAGMA foreign_keys = ON`).

## Shared State

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|-------------------|-----------|-----------|--------|
| `expense_ledger` (members + expenses) | API handlers (read/write), SPA (read via API) | single SQLite file under `DATA_DIR`; single writer (Express process) | one authoritative shared list visible from any browser; the SPA keeps no duplicate of it | REQ-004 |

## Technology Choices

| Area | Choice | Rationale | Alternatives Considered |
|------|--------|-----------|------------------------|
| Frontend | React + Vite + TypeScript | course stack; reuse of CalcApp skills | Svelte, plain JS |
| Server | Node + Express | course stack; one process for SPA + API | Fastify, Flask |
| Persistence | `node:sqlite` (built into Node) | no native module; ARM64-safe; satisfies REQ-004/REQ-101 | Postgres (needs a second service), `localStorage` (fails REQ-004) |
| Money | integer cents (DEC-001) | exact sums, balances sum to 0 | floats |
| Tests | Vitest (API with supertest, pages with jsdom) | course stack; runs in the Docker build | Jest, pytest |

## Security Notes

_Produced by the design-time security pass (Step 5.5). Residual risks are accepted via DEC-004 (public access) and DEC-005 (rate limiting deferred)._

- **Access model (DEC-004):** the app is public and unauthenticated; every route is world-readable and world-writable. **Obligation:** only **fictitious demo data** — never enter personal data (names, addresses, medical/legal content); the app and its data are deleted after the course. A one-line warning sits next to the description field.
- **Output encoding (M1):** ledger fields (descriptions, names) are rendered **only as text nodes**; `dangerouslySetInnerHTML` is forbidden for any ledger field. A `Content-Security-Policy` header (`default-src 'self'; object-src 'none'; frame-ancestors 'none'`) is applied.
- **Input typing & bounds (M3):** see DES-003. Row/array bounds: ≤ 50 members, ≤ 5,000 expenses, `participant_ids` ≤ number of members, request body ≤ 100 KB (`express.json()` default). **Enforcement note (sprint 2):** the *expense* cap is enforced atomically (DES-005); the *member* cap is a non-transactional count-then-insert — see `## Security Notes` and TASK-016. Do not read "≤ 50 members" as transactionally guaranteed.
- **Injection (M2):** parameterized SQL only; FKs enforced; participant rows validated then written in one transaction.
- **Error handling (M6):** no paths, SQL, or stack traces in responses; no request-body logging in the design's error contract.
- **Transport & headers (M5):** TLS is terminated by the platform (HTTPS, HSTS upstream); security headers (CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `frame-ancestors 'none'`); **no CORS** — the SPA is same-origin via relative `/api/…`. **Corrected at the sprint-2 fix (RVW-701):** the header middleware was registered *after* the body parser, so a parse failure (`next(err)`) skipped it and the 400/413/415 responses shipped **without** these headers — this claim was false on exactly the paths sprint 2 added. The middleware now runs first, and `tests/fix-regressions.test.ts` asserts the headers on a 400.
- **Rate limiting (H2, DEC-005):** per-IP rate limiting is **deferred** for this short-lived demo; bounded row caps + body limit are the interim mitigation. Review trigger: before any longer-lived or non-demo deployment.
- **Supply chain (L1):** `package-lock.json` committed; tests run in the build. Pin the base image by digest and run `npm audit` in CI in a hardening sprint.
- **CSRF (L4):** not a distinct boundary here (no session/auth to hijack); documented so no meaningless CSRF token is added while DEC-004 stands.

### Sprint-2 security pass (Step 5.5)

_Findings RVW-501..507 — 0 HIGH / 5 MEDIUM / 2 LOW. The four MEDIUMs on the new error boundary were **amended into DES-004 and DES-005** (message pinning, bounded range guard, minimal logging, typed capacity sentinel + busy timeout). The remaining items are recorded here as factual notes; the residual member-path debt is filed as **TASK-016**._

- **M3 enforcement asymmetry (RVW-504).** The `≤ 50 members` bound is a **non-transactional** count-then-insert (`server/app.ts:55-59`), unlike the expense cap after DES-005. Not reachable today (single process, synchronous `DatabaseSync`, no `await` between the two calls), hence not exploitable — but it must not be presented as transactionally guaranteed. Deliberate for sprint 2 (budget is full at 3/3); the fix is TASK-016.
- **Member-capacity refusal returns `409` (RVW-507).** `server/app.ts:56` answers a 51st member with `409`, while REQ-005 AC2 requires `400` and DEC-011 chose a single code for capacity refusals. Sprint 2 does not change it; TASK-016 aligns it. Until then, REQ-005 AC2's `400` is the *target* TASK-016 delivers, not the behaviour on `main`.
- **Log growth (RVW-503).** Each malformed or oversized body could write up to 100 KB to the log under the old handler; DES-004 now mandates a minimal structured record. DEC-005's "bounded" claim covers row growth and body size, **not** log volume — rate limiting stays deferred (DEC-005) for the demo lifetime.
- **Busy timeout (RVW-506).** No `PRAGMA busy_timeout` today; required by DES-005's hardening note.

## Inform-tier Decisions

_Autonomous choices made during sprint-2 DESIGN (P7), accepted as-is at the Step 7 closure (2026-12-10)._

- **The expense cap is a persistence concern, not input validation.** The cap check moves into `addExpense` rather than staying in the route, which keeps DES-003's "validate at the API boundary" rule intact — capacity is store state, not input validity.
- **`BEGIN IMMEDIATE` over a plain `BEGIN`** for the write transaction: the write lock is taken at transaction start, which is what makes the count+insert atomic rather than merely sequential.
- **DES-001..003 are kept in this sprint's file** (they arrived via the compound seeding) because the system-overview sections and the REQS traceability matrix reference them; the per-sprint ownership rule is stated in a note above `## Design Decisions`.
- **New decisions numbered DES-004/DES-005** with a pointer added inside DES-003, rather than editing the sprint-1 decision in place.
- **The member-path asymmetry is documented and filed, not silently fixed or over-claimed:** sprint 2 records it in `## Security Notes` (with the M3 wording corrected) and files TASK-016, rather than growing TASK-004 past the 3-pt budget.
- **LOW security findings (RVW-506/507) were routed to `## Security Notes`** instead of Gates, per the Step 5.5 triage rules.
- **`test-strategy.md` was set `seeded → draft`** because DESIGN edited it to wire the REQ-006 spine (OQ-004) — its first edit flips it out of the seeded state, even though the TST definitions themselves belong to `/gse:tests`.

## Open Questions

_Sprint-2 OQ-003, OQ-004 and OQ-005 were raised at REQS and **all three were resolved here at DESIGN** (2026-12-10) — see `reqs.md → ## Open Questions` for the recorded answers, and DES-004 / DES-005 / DEC-011 / DEC-012 for their design consequences. None pending._

## Inform-tier Decisions

- Free-text member names (no accounts, no uniqueness) — REQ-005 accepts duplicates.
- API error body is `{ "error": "<message>" }` (matches the starter convention).
- Integer cents + largest-remainder split with ties by member join order (per DEC-001).
- Participant order does not affect the split (splits are computed on the participant set, ordered by member join order).

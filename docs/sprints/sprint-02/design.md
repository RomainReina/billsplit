---
gse:
  type: design
  sprint: 2
  branch: gse/sprint-01/integration
  traces:
    derives_from: [TASK-002]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-101, REQ-102]
    tested_by: []
    decided_by: [DEC-001, DEC-002, DEC-003, DEC-004, DEC-005]
  status: seeded
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Design — Sprint 1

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
  - **Uniform error contract:** known validation failures → `400 {error}` with a safe, user-independent message (never echo raw input); **any unexpected failure → `500 {"error":"internal error"}`**, full detail to server-side logs only (no paths, no SQL, no stack in the response).
- **Rationale:** single, testable rule set; matches the starter's convention; the domain layer can assume valid input.
- **Trade-offs:** the service is trusted internally; a second caller would need to validate too (none planned).
- **Implements:** REQ-001, REQ-005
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
  - `POST /api/members` body `{ name }` → `201` `{ id, name }` · **Errors:** `400 {error}` (empty or > 60-char name)
  - **Invariants:** names need not be unique; ids are stable and never reused.

### Interface: Expenses API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/expenses` → `200` `[{ id, description, amount_cents, payer_id, participant_ids[], created_at }]`
  - `POST /api/expenses` body `{ description, amount_cents, payer_id, participant_ids[] }` → `201` `{ id, … }`
  - **Errors:** `400 {error}` for any typed-validation failure (see DES-003).
  - **Invariants:** `amount_cents` is a finite integer; every participant is a member; a repayment is payer = debtor, sole participant = creditor.

### Interface: Balances API

- **Provider:** Express API · **Consumer:** React SPA
- **Contract:**
  - `GET /api/balances` → `200` `[{ member_id, name, balance_cents }]`
  - **Invariants:** the sum of `balance_cents` is exactly `0`; each expense splits equally (integer cents, largest remainder, ties by member join order — DEC-001).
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
- **Input typing & bounds (M3):** see DES-003. Row/array bounds: ≤ 50 members, ≤ 5,000 expenses, `participant_ids` ≤ number of members, request body ≤ 100 KB (`express.json()` default).
- **Injection (M2):** parameterized SQL only; FKs enforced; participant rows validated then written in one transaction.
- **Error handling (M6):** no paths, SQL, or stack traces in responses; no request-body logging in the design's error contract.
- **Transport & headers (M5):** TLS is terminated by the platform (HTTPS, HSTS upstream); security headers (CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `frame-ancestors 'none'`); **no CORS** — the SPA is same-origin via relative `/api/…`.
- **Rate limiting (H2, DEC-005):** per-IP rate limiting is **deferred** for this short-lived demo; bounded row caps + body limit are the interim mitigation. Review trigger: before any longer-lived or non-demo deployment.
- **Supply chain (L1):** `package-lock.json` committed; tests run in the build. Pin the base image by digest and run `npm audit` in CI in a hardening sprint.
- **CSRF (L4):** not a distinct boundary here (no session/auth to hijack); documented so no meaningless CSRF token is added while DEC-004 stands.

## Open Questions

_None pending._

## Inform-tier Decisions

- Free-text member names (no accounts, no uniqueness) — REQ-005 accepts duplicates.
- API error body is `{ "error": "<message>" }` (matches the starter convention).
- Integer cents + largest-remainder split with ties by member join order (per DEC-001).
- Participant order does not affect the split (splits are computed on the participant set, ordered by member join order).

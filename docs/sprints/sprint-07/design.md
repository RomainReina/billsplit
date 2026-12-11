---
gse:
  type: design
  sprint: 7
  branch: gse/sprint-07/integration
  traces:
    derives_from: [PLN-005, PLN-006, PLN-007]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-101, REQ-102, REQ-103]
    tested_by: [TST-053, TST-053b, TST-054, TST-055, TST-056]
    decided_by: [DES-012]
  status: approved
  carried_from: 6
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Design — Sprint 7 (carried over)

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-06/design.md`. It carries **only the system-overview sections** (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State, Technology Choices).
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
                                  [Persistence (server/db.ts)] --> [SQLite: DATA_DIR/app.db (laptop) · /data/miniproject.db (container)]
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

_This sprint's DES- decisions._

### DES-012 — Deployment: the course training server, the stack Dockerfile unchanged, data under `/data`

- **Sprint:** 7
- **Traces:** derives_from: [REQ-101, REQ-009] · implements: [REQ-101, REQ-009] · decided_by: []
- **Context:** TASK-025 (the first deploy, advisor #5) and TASK-009 (the README's live address, REQ-009 AC3).
- **Decision:** deploy via **`/gse:deploy` in training mode** (the course server). The **stack's `Dockerfile` is used as-is** — one **ARM64** container, one HTTP port (**3000**), `/` answers 200 within 2 minutes (REQ-101). The SQLite DB lives under **`/data`** (mounted by the course `tutor data` helper), so it **survives redeploys**; everything else in the container resets each deploy.
- **Secrets:** the course `.env` (server address, key, `DEPLOY_USER`) sits at the project root, **git-ignored**; the deploy reads it **from disk** — it is never committed and never printed.
- **Token blast radius (RVW-1804):** the deploy's `COOLIFY_API_TOKEN` is the **shared course token** — it grants write access to **every learner app** on the shared server, not just this one. It is a course-dedicated token (revoked at course end); recovery from a damaged/removed app is a re-run of `/gse:deploy`; the instructor clears learner apps with `/gse:deploy --training-reap --all`. The `.env` is git-ignored and excluded from the image (`.dockerignore`), so the token never leaves the machine.
- **Constraints that shape the delivery:** the repo must be **public** (the server pulls from GitHub); the server **cannot pass environment variables** to the app (fine — BillSplit needs no secrets); **512 MB / half a CPU** per app.
- **Reversibility:** Low cost — a redeploy or rollback is a command; nothing in the code changes.
- **Review trigger:** if the server build fails twice, keep the demo on the laptop (the advisor's time-box).
- **Status:** accepted

## Security Notes

_Security pass (sprint 7 — the deploy). Findings: **2 MEDIUM / 1 LOW**, addressed here; no HIGH._

- **RVW-1804 (MEDIUM) — the shared token's blast radius.** Recorded in DES-012's "Token blast radius" bullet: the token is server-wide, course-dedicated, revoked at course end.
- **RVW-1803 (MEDIUM) — two live apps.** Resolved by making **`miniproject-v05` canonical** (persistent `/data`); the README documents the deprecated `miniproject-learnerv05` (no `/data`), to be removed by the trainer. *(No per-app delete exists in `deploy.py`; the removal is a trainer/dashboard action.)*
- **RVW-1813 (LOW) — CSP `base-uri`/`form-action`.** The production CSP is `default-src 'self'; object-src 'none'; frame-ancestors 'none'`. Adding `base-uri 'none'; form-action 'self'` is defense-in-depth; **deferred** (TST-021 already forbids raw-HTML injection, and the CSP has been unchanged since sprint 1 — a dedicated pass would re-verify TST-061's byte-pinning).

## Open Questions

_Only `status: pending` design questions are carried to the next sprint._

_None pending._


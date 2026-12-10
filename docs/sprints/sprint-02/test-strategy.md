---
gse:
  type: test
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [PLN-002]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-101, REQ-102]
    decided_by: [DEC-001, DEC-003, DEC-009, DEC-010, DEC-011, DEC-012, DEC-014]
  status: approved
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 2

> TST ids are project-unique and never reused. Each TST names the REQ it checks in `**Validates:**`.
> Validation tests derive from REQS acceptance criteria; verification tests from DESIGN; policy tests from DEC/design rules.
> Reviewed by the test-strategist TST-SPEC pass (RVW-201..209 resolved).

## Test Strategy

- **Domain:** web
- **Pyramid target:** Unit 50% / Integration 30% / E2E 15% / Policy 5%
- **Coverage target:** 60% (`.gse/config.yaml → testing.coverage.minimum`)
- **Framework:** Vitest (API tests with supertest + in-memory SQLite; page tests with jsdom)
- **Rationale:** (1) web project — a React SPA over an Express API, so the pyramid leans unit+integration; (2) the highest-risk code is money arithmetic (rounding, "sum to 0") and input validation, which is unit-testable and worth dense coverage; (3) all `must` REQs need 100% acceptance coverage, and the REQ-102 perf gap needs a dedicated measurement test.
- **Alternative considered:** test-after (write code, then a few E2E tests). *Now:* faster to start, but boundary bugs (rounding, unknown-payer) surface late; *3 months:* brittle E2E suite, weak regression net; *1 year:* refactors become risky. Rejected — acceptance-criteria-first (`atdd`/`auto`) gives a red/green signal per REQ.
- **Revisit when:** a security-sensitive module appears (auth/crypto), a new sub-domain is added, a HIGH quality gap is found, or the mode changes.
- **CI:** all levels run in the Docker build (`TEST_CMD = npm run test:run`) — a failing test stops the deployment; unit + integration + policy run on every push.
- **Level note (Inform):** E2E is under the 15% target and Policy over 5% this sprint (no UI tasks). The missing E2E weight is picked up by TST-024; deviation is intentional for a foundation sprint.
- **Sprint 2 delta (Inform):** six integration TSTs are added — TST-025 (the expense-cap boundary, REQ-001 AC5) and TST-026..030 (the API error contract from REQ-006: the 400 malformed-body path with no input echoed, the 413 oversized path, the canonical 500, the bounded 4xx range guard, and the typed capacity sentinel). No pyramid change; the E2E level stays deferred (DEC-007) since sprint 2 has no UI and nothing to deploy.

## Unit Tests

### TST-001 — Expense validation accepts a valid expense (precondition of AC1)
- **Validates:** REQ-001 (AC1 precondition; storage asserted by TST-015, balances by TST-004)
- **Given:** members 1=Alice, 2=Bob, 3=Carol · **When:** validate `{amount_cents:9000, description:"rent", payer_id:1, participant_ids:[1,2,3]}` · **Then:** accepted
- **Level:** unit

### TST-002 — Expense validation rejects invalid inputs and boundaries
- **Validates:** REQ-001 (AC2)
- **Given/When:** amount 0, -5, 1.5, "100", null, **100000001**; description "" and 201 chars; payer_id 99; participant_ids [], a duplicate id, an over-long array
- **Then:** each rejected · **Valid boundaries accepted:** amount 1 and 100000000, description 200 chars, name 60 chars
- **Level:** unit

### TST-003 — Payer differs from participants
- **Validates:** REQ-001 (AC4) · **Given:** 30.00 paid by Alice, participants Bob & Carol · **Then:** Alice +30.00, Bob -15.00, Carol -15.00
- **Level:** unit

### TST-004 — Net balances for one equal split
- **Validates:** REQ-002 (AC1) · **Given:** 90.00 by Alice, all three · **Then:** Alice +60.00, Bob -30.00, Carol -30.00
- **Level:** unit

### TST-005 — Net balances for two expenses sum to 0
- **Validates:** REQ-002 (AC2) · **Given:** 90.00 (Alice) + 15.00 (Bob), equal split · **Then:** Alice +55.00, Bob -20.00, Carol -35.00; sum 0.00
- **Level:** unit

### TST-006 — Uneven split uses largest remainder
- **Validates:** REQ-002 (AC3) · **Given:** 10.00 among Alice, Bob, Carol (join order) · **Then:** Alice 3.34, Bob 3.33, Carol 3.33; sum 10.00
- **Level:** unit

### TST-007 — Settle-up greedy, single creditor
- **Validates:** REQ-003 (AC1) · **Given:** +55.00 / -20.00 / -35.00 · **Then:** Carol→Alice 35.00, Bob→Alice 20.00
- **Level:** unit

### TST-008 — Settle-up greedy, multiple creditors
- **Validates:** REQ-003 (AC2) · **Given:** +40.00 (Alice), +10.00 (Bob), -30.00 (Carol), -20.00 (Dave) · **Then:** Carol→Alice 30.00, Dave→Alice 10.00, Dave→Bob 10.00
- **Level:** unit

### TST-009 — Settle-up with zero balances is empty
- **Validates:** REQ-003 (AC3) · **Then:** no payments
- **Level:** unit

### TST-010 — Member name validation
- **Validates:** REQ-005 (AC2) · **Given/When:** name "" and 61 chars · **Then:** rejected; 60 chars accepted
- **Level:** unit

> **Sprint-2 additions (TST-028..TST-031) — `unit`, not `integration`.** Each of these needs a fabricated error or a mocked dependency, because **no public request path can produce its Given**: `body-parser` only ever sets 4xx statuses, the API's own refusal is the typed `CapacityError` (400), a genuine throw carries no `status`, and FK/CHECK violations are prevented upstream by DES-003 validation. Written as black-box HTTP tests they would pass vacuously (TST-SPEC RVW-601/602/606). The seam is **DEC-014**: `server/app.ts` exports its error-handler middleware, and the persistence module is mocked with `vi.mock`.

### TST-028 — A forced unexpected failure answers the canonical 500
- **Validates:** REQ-006 (AC3) · **Given** the error handler receives a bare `Error` carrying no `status`, **When** it handles it, **Then** the response is `500 {"error":"internal error"}` and the body carries no stack, no SQL and no file path. **Forcing:** call the exported handler directly (DEC-014) — no HTTP round-trip.
- **Level:** unit · **Implements:** DES-004, DEC-011, DEC-014

### TST-029 — The 4xx passthrough is bounded (range guard)
- **Validates:** DES-004 (range guard) — contributes to REQ-006 (AC3) · **Given** the error handler receives a fabricated error carrying the sentinel message `ZZLEAK` with `status: 503`, and separately one whose status is the string `"400"` or the number `399`, **When** it handles each, **Then** every response is the canonical `500 {"error":"internal error"}` and `ZZLEAK` appears nowhere in it — a 5xx-typed, non-integer or out-of-range error is never passed through (RVW-601, RVW-608)
- **Level:** unit · **Implements:** DES-004 (range guard), DEC-011, DEC-014

### TST-030 — A non-capacity throw from the write path is a 500, not a 400
- **Validates:** DES-005 (typed sentinel) — contributes to REQ-006 (AC3) · **Given** `addExpense` is mocked (DEC-014) to throw a bare `Error("boom")`, **When** `POST /api/expenses` runs, **Then** the answer is the canonical `500`; **and Given** it throws the typed `CapacityError`, **Then** the answer is `400`. The discriminator is the error **type**, not the fact of throwing (RVW-602, RVW-608)
- **Level:** unit · **Implements:** DES-005 (typed sentinel), DEC-012, DEC-014

### TST-031 — The error log carries no request body (DES-004's logging clause)
- **Validates:** DES-004 (minimal structured logging) — contributes to REQ-006 (AC4) · **Given** the error handler handles an error whose attached body contains the canary `ZZCANARY9f3` (as `body-parser` attaches `err.body`), **When** the logger is spied on, **Then** the logged record carries only `{timestamp, method, path, status, errorName}` and the canary appears nowhere in it (RVW-607)
- **Level:** unit · **Implements:** DES-004 (logging clause), DEC-011, DEC-014

## Integration Tests

### TST-011 — Members API round-trip
- **Validates:** REQ-005 (AC1) · POST /api/members {name:"Alice"} → 201; GET → contains Alice
- **Level:** integration

### TST-012 — Members API rejects an empty name
- **Validates:** REQ-005 (AC2) · POST {name:""} → 400 {error}
- **Level:** integration

### TST-013 — Expense API rejects an unknown payer/participant
- **Validates:** REQ-005 (AC3) · payer_id 99 → 400; participant_ids [99] → 400
- **Level:** integration

### TST-014 — Repayment recorded as an expense
- **Validates:** REQ-001 (AC3) · POST repayment (Bob→Alice 20.00) → 201; GET /api/balances → **Bob +2000, Alice -2000** — *(RVW-942 / RVW-1002: corrected. This line still carried the inverted attribution after AC3 and TST-032 were fixed, so the file asserted both signs for the same criterion at once. The balances assertion is now also stated in TST-032.)*
- **Level:** integration

### TST-015 — Expense stored and read back
- **Validates:** REQ-001 (AC1) · POST (90.00, Alice, all three) → 201; GET /api/expenses returns it with 3 participants
- **Level:** integration

### TST-016 — Data survives a DB reopen
- **Validates:** REQ-004 (AC2) · write 2 expenses; close; reopen the file DB; read → both present, balances unchanged
- **Level:** integration

### TST-017 — Concurrent appends are both stored
- **Validates:** REQ-004 (AC3) · two near-simultaneous POSTs → both stored; no lost update
- **Level:** integration

### TST-022 — Expense API rejects invalid input and stores nothing
- **Validates:** REQ-001 (AC2) · POST /api/expenses {amount_cents:0} → 400 {error}; then GET /api/expenses unchanged
- **Level:** integration

> **Sprint-2 additions (TST-025..TST-031).** Black-box HTTP tests stay `integration` here (TST-025/026/027); the tests that need a fault-injection seam are `unit` and live in the Unit Tests section (TST-028..031), because no public request path can produce their Given (TST-SPEC RVW-601/602/606). The seam is **DEC-014**.

### TST-025 — Expense cap boundary: the 5,000th accepted, the 5,001st refused
- **Validates:** REQ-001 (AC5) · **Given** 4,999 expenses are stored, **When** the 5,000th is submitted, **Then** it is accepted with `201` and the stored count becomes 5,000; **and Given** 5,000 stored, **When** a 5,001st is submitted, **Then** it is refused with `400 {error}` and the count stays 5,000. **Both ends are asserted** — a bound written off-by-one (`>=` instead of `>`) must fail this test rather than pass it (RVW-603).
- **Level:** integration · **Implements:** DES-005, DEC-012

### TST-026 — Malformed JSON body answers 400, with the fixed literal and no echoed input
- **Validates:** REQ-006 (AC1, AC4) · **Given** a malformed JSON body containing the canary `ZZCANARY9f3`, **When** it is posted to an `/api` route, **Then** the response is exactly `400 {"error":"invalid JSON body"}` — **the exact literal is what satisfies AC4 on this path**, and it is the assertion that falsifies (an implementation echoing `err.message` fails it). The former "no re-encoded form" clause was **removed at RVW-782**: it compared the canary to its own JSON-escaped form, which for this canary is character-identical, so it could not fail independently.
- **Level:** integration · **Implements:** DES-004, DEC-011

### TST-027 — Oversized body answers 413 with the fixed literal and no echoed input
- **Validates:** REQ-006 (AC2, AC4) · **Given** a request body larger than the pinned 102 400-byte limit containing the canary, **When** it is posted, **Then** the response is exactly `413 {"error":"request body too large"}` — **the fixed literal is what satisfies AC4 here.** **Restated at RVW-781:** the canary now sits in the readable prefix (it was appended *past* the limit, where no implementation could ever emit it), but body-parser refuses on the declared Content-Length without reading the stream, so the literal remains the real assertion — the test does **not** claim to prove an echo is impossible on this path.
- **Level:** integration · **Implements:** DES-004, DEC-011

### TST-032 — Repayment reflected in the balances (declared; blocked on TASK-005)
- **Validates:** REQ-001 (AC3, balances half) · **Given** a repayment stored as an ordinary expense (payer Bob, sole participant Alice), **When** `GET /api/balances` runs, **Then** **Bob is `+2000` and Alice is `-2000`** — the debtor's balance rises and the creditor's falls. *(Corrected alongside REQ-001 AC3 at TASK-005: the expectation previously had the two members' signs swapped.)*
- **Level:** integration · **Implements:** DES-001, DEC-002
- **Status:** **implemented — TASK-005** (branch `gse/sprint-02/feat/balances`, commit `6c46296`; pending merge). *Corrected at RVW-943/RVW-1002: this line read "declared, NOT implemented" and was re-committed 18 minutes AFTER the endpoint became real — two artefacts in one commit contradicting each other.*

## E2E Tests

> _Inform: the E2E level is **deferred for sprints 1–2** (no Docker daemon in this environment; TST-018's subject — the deployed container — does not exist until TASK-007/`/gse:deploy`). Per **DEC-007**. This section is the explicit per-sprint deferral the Step 1.5 level guardrail asks for, so E2E is not counted as an unexecuted declared level._

### TST-018 — One container serves the app (platform + memory)
- **Validates:** REQ-101 · build image → `docker inspect` Architecture = **arm64**; start container → `/` returns 200 within 2 min; container RSS ≤ **512 MB**
- **Level:** e2e

### TST-024 — Reload and a second browser show the same data
- **Validates:** REQ-004 (AC1) · add 2 expenses; reload the client and open a second browser session against the same DB → both expenses and balances visible
- **Level:** e2e

## Performance Tests

### TST-023 — Balances respond quickly
- **Validates:** REQ-102 (quality_gap: true) · seed 1,000 expenses; 20 warm sequential `GET /api/balances`; assert **p95 ≤ 300 ms**
- **Level:** performance

## Policy Tests

### TST-019 — Money is integer cents (no float arithmetic on amounts)
- **Enforces:** amounts stored/computed as integer cents; no float arithmetic on money · **Source:** DEC-001 · **Tool:** custom · **Level:** policy

### TST-020 — DB access only through the persistence layer
- **Enforces:** SQLite accessed only via `server/db.ts` (no raw `node:sqlite` imports elsewhere) · **Source:** DES-002 · **Tool:** custom import-boundary check · **Level:** policy

### TST-021 — Ledger fields rendered as text (no stored XSS)
- **Enforces:** no `dangerouslySetInnerHTML` on ledger fields · **Source:** DES-003 / Security Notes (M1) · **Tool:** eslint-plugin-react (no-danger) · **Level:** policy

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| In-memory SQLite (fresh per test) | API/integration isolation | created by the test app factory |
| Members Alice/Bob/Carol | matches the card's examples | seeded in tests |
| 1,000-expense seed | REQ-102 perf measurement | generated in TST-023 |

## Coverage Map

| Requirement | Unit | Integration | E2E | Performance | Risk |
|-------------|------|-------------|-----|-------------|------|
| REQ-001 | TST-001, TST-002, TST-003 | TST-014, TST-015, TST-022, TST-025, TST-032 | — | — | high |
| REQ-002 | TST-004, TST-005, TST-006 | — | — | — | high |
| REQ-003 | TST-007, TST-008, TST-009 | — | — | — | high |
| REQ-004 | — | TST-016, TST-017 | TST-024 | — | high |
| REQ-005 | TST-010 | TST-011, TST-012, TST-013 | — | — | medium |
| REQ-006 | TST-028, TST-029, TST-030, TST-031 | TST-026, TST-027 | — | — | high |
| REQ-101 | — | — | TST-018 | — | medium |
| REQ-102 | — | — | — | TST-023 | medium |

## Notes

- **Sprint 1 produced:** TST-001/002/010 (validation), TST-011/012 (members), TST-015 (expense storage at the DB layer), plus the policy suite TST-019/020/021. TST-003/004–009 (balances/settle-up) and TST-013/014/016–018/022–024 execute when their implementing tasks (TASK-004..009) are produced; TST-015's API form lands with TASK-004.
- `testing.strategy: auto` → acceptance test first for tasks with acceptance criteria (TDD red→green).
- TST-023 (REQ-102) is a `quality_gap` test closing the perf gap from the REQS quality checklist.
- **Sprint-2 spine (wired at `/gse:design`, OQ-004; TSTs derived at `/gse:tests`):** **TST-025..TST-031** now cover the two obligations. TST-025 pins the cap boundary (both ends); TST-026/027 are the black-box integration tests of the 400 and 413 paths; TST-028..031 are `unit` tests exercising the exported error handler and a mocked persistence module (DEC-014) — the canonical 500, the bounded range guard, the capacity-vs-generic discriminator, and the logging clause. All seven are implemented by TASK-004 under `atdd` (acceptance test first, run and seen failing, then the code); until then they are *declared but not implemented* and the deterministic TST-implementation check reports them as such.
- **Pending realignment (RVW-610):** TST-007/TST-008 assert the *greedy* walk while REQ-003's capability (status `reviewed`) states the *exact* minimum — a live contradiction inherited from sprint 1. They execute only when TASK-006 is built; TASK-013 (sprint 3, DEC-008) realigns REQ-003, the design, TST-007/008 and TASK-006 together. Left visible here rather than latent.

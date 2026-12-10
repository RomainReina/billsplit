---
gse:
  type: test
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [PLN-002]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-101, REQ-102]
    decided_by: [DEC-001, DEC-003, DEC-011, DEC-012]
  status: draft
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 1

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
- **Validates:** REQ-001 (AC3) · POST repayment (Bob→Alice 20.00) → 201; GET /api/balances → Alice +2000, Bob -2000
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

## E2E Tests

> _Inform: the E2E level is **deferred for sprint 1** (no Docker daemon in this environment; TST-018's subject — the deployed container — does not exist until TASK-007/`/gse:deploy`). Per **DEC-007**._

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
| REQ-001 | TST-001, TST-002, TST-003 | TST-014, TST-015, TST-022 | — | — | high |
| REQ-002 | TST-004, TST-005, TST-006 | — | — | — | high |
| REQ-003 | TST-007, TST-008, TST-009 | — | — | — | high |
| REQ-004 | — | TST-016, TST-017 | TST-024 | — | high |
| REQ-005 | TST-010 | TST-011, TST-012, TST-013 | — | — | medium |
| REQ-006 | — | — (TST to add at /gse:tests) | — | — | high |
| REQ-101 | — | — | TST-018 | — | medium |
| REQ-102 | — | — | — | TST-023 | medium |

## Notes

- **Sprint 1 produced:** TST-001/002/010 (validation), TST-011/012 (members), TST-015 (expense storage at the DB layer), plus the policy suite TST-019/020/021. TST-003/004–009 (balances/settle-up) and TST-013/014/016–018/022–024 execute when their implementing tasks (TASK-004..009) are produced; TST-015's API form lands with TASK-004.
- `testing.strategy: auto` → acceptance test first for tasks with acceptance criteria (TDD red→green).
- TST-023 (REQ-102) is a `quality_gap` test closing the perf gap from the REQS quality checklist.
- **Sprint-2 spine, wired at `/gse:design` (OQ-004):** two new obligations for `/gse:tests` — a TST for **REQ-006** (API error contract: malformed body → 400, oversized body → 413, forced internal failure → 500, safe body in all three) and a TST for **REQ-001 AC5** (the cap boundary: 5,000th accepted, 5,001st refused with 400, nothing stored). Both trace to TASK-004 (DES-004, DES-005).

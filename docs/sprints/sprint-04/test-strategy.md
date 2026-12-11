---
gse:
  type: test
  sprint: 4
  branch: gse/sprint-04/integration
  traces:
    derives_from: [PLN-003, PLN-004]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-101, REQ-102, REQ-103]
    decided_by: [DEC-001, DEC-003, DEC-009, DEC-010, DEC-011, DEC-012, DEC-014, DEC-019, DEC-021]
  status: approved
  carried_from: 3
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Test Strategy — Sprint 3 (carried over)

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-03/test-strategy.md`. It carries **only** the `## Test Strategy` and `## Test Data` sections. TST definitions stay in the sprint where they were written and are **not** carried; this sprint's `/gse:tests` will add its own TST ids (next id = highest TST number found in any sprint, archive included, + 1).

## Test Strategy

- **Domain:** web
- **Pyramid target:** Unit 50% / Integration 30% / E2E 15% / Policy 5%
- **Coverage target:** 60% (`.gse/config.yaml → testing.coverage.minimum`)
- **Framework:** Vitest (API tests with supertest + in-memory SQLite; page tests with jsdom)
- **Rationale:** (1) web project — a React SPA over an Express API, so the pyramid leans unit+integration; (2) the highest-risk code is money arithmetic (rounding, "sum to 0") and input validation, which is unit-testable and worth dense coverage; (3) all `must` REQs need 100% acceptance coverage, and the REQ-102 perf gap needs a dedicated measurement test.
- **Alternative considered:** test-after (write code, then a few E2E tests). *Now:* faster to start, but boundary bugs (rounding, unknown-payer) surface late; *3 months:* brittle E2E suite, weak regression net; *1 year:* refactors become risky. Rejected — acceptance-criteria-first (`atdd`/`auto`) gives a red/green signal per REQ.
- **Revisit when:** a security-sensitive module appears (auth/crypto), a new sub-domain is added, a HIGH quality gap is found, or the mode changes.
- **CI:** all levels run in the Docker build (`TEST_CMD = npm run test:run`) — a failing test stops the deployment; unit + integration + policy run on every push.
- **Level note (Inform, sprint 3):** this sprint's UI task (TASK-008) brings the first `e2e` weight (TST-040, a manual browser check) and a `policy` test for the API boundary (TST-039). The strategy is otherwise unchanged.

## Test Cases — Sprint 4

_Derived from REQ-008 (5 acceptance criteria). Next id block: TST-042 .. TST-048 (highest existing TST id was TST-041). `unit` = pure-function / jsdom; `integration` = supertest API; `policy` = static; `performance` = timing._

### TST-042 — `splitExpense` splits evenly and sums exactly
- **Level:** unit
- **Validates:** REQ-008 (AC1, AC2)
- **Given/When/Then:** given 50.00 across Alice/Bob/Carol in join order, when `splitExpense(5000, [1,2,3])` runs, then the shares are Alice 16.67, Bob 16.67, Carol 16.66 and they sum to 5000.
- **File:** `tests/expense-split.test.ts`

### TST-043 — `splitExpense` uses the balances' largest-remainder rule
- **Level:** unit
- **Validates:** REQ-008 (AC3)
- **Given/When/Then:** given 10.00 across Alice/Bob/Carol, then the shares are Alice 3.34, Bob 3.33, Carol 3.33 — identical to `computeBalances`' split.
- **File:** `tests/expense-split.test.ts`

### TST-044 — `splitExpense` handles a single participant and a payer who is not one
- **Level:** unit
- **Validates:** REQ-008 (AC4)
- **Given/When/Then:** given a repayment (payer Bob, sole participant Alice, 20.00), then Alice's share is 20.00; given Alice pays 30.00 shared only by Bob/Carol, then their shares are 15.00 / 15.00.
- **File:** `tests/expense-split.test.ts`

### TST-045 — `GET /api/expenses` carries each participant's share, summing exactly
- **Level:** integration
- **Validates:** REQ-008 (AC5)
- **Given/When/Then:** given stored expenses, when `GET /api/expenses` is called, then each expense carries `shares: [{ member_id, share_cents }]` and each expense's shares sum exactly to its `amount_cents`.
- **File:** `tests/expense-split-api.test.ts`

### TST-046 — The page renders one line per participant with their share
- **Level:** unit (jsdom)
- **Validates:** REQ-008 (AC1)
- **Given/When/Then:** given an expense with shares from the API, when the page shows the Expenses section, then each participant appears on its own line with their share (Alice 16.67 / Bob 16.67 / Carol 16.66).
- **File:** `tests/App.test.tsx` (mocks `src/api.ts`)

### TST-047 — The split stays one source of truth (no client-side money arithmetic)
- **Level:** policy
- **Validates:** REQ-008 (the AC5 intent)
- **Given/When/Then:** a static scan of `src/` finds no largest-remainder / share computation (the page renders the server's `shares`).
- **File:** `tests/policy.test.ts`

### TST-048 — The expenses listing (with shares) meets REQ-102's p95 target
- **Level:** performance
- **Validates:** REQ-102 (widened to `GET /api/expenses`)
- **Given/When/Then:** given 1,000 seeded expenses, when `GET /api/expenses` is requested 20 warm sequential times, then p95 ≤ 300 ms.
- **File:** `tests/expenses-perf.test.ts`

### TST-049 — `POST /api/expenses` does NOT carry shares (the create shape)
- **Level:** integration
- **Validates:** REQ-008 (the DES-009 contract — the split is exposed on the GET listing only)
- **Given/When/Then:** given a valid expense, when it is created, then the 201 response has no `shares` field (while `GET /api/expenses` carries them) — the contract `src/api.ts`'s `CreatedExpense` type asserts.
- **File:** `tests/expense-split-api.test.ts`

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| In-memory SQLite (fresh per test) | API/integration isolation | created by the test app factory |
| Members Alice/Bob/Carol | matches the card's examples | seeded in tests |
| 1,000-expense seed | REQ-102 perf measurement | generated in TST-023 |

---
gse:
  type: test
  sprint: 5
  branch: gse/sprint-05/integration
  traces:
    derives_from: [PLN-003, PLN-004, PLN-005]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-101, REQ-102, REQ-103]
    decided_by: [DEC-001, DEC-003, DEC-009, DEC-010, DEC-011, DEC-012, DEC-014, DEC-019, DEC-021, DEC-023, DEC-024]
  status: approved
  carried_from: 4
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Test Strategy — Sprint 5 (carried over)

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-04/test-strategy.md`. It carries **only** the `## Test Strategy` and `## Test Data` sections. TST definitions stay in the sprint where they were written and are **not** carried; this sprint's `/gse:tests` will add its own TST ids (next id = highest TST number found in any sprint, archive included, + 1).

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
- **Level note (Inform, sprint 5):** this sprint **changes only two REQs** — REQ-003 (the settle-up rule, DEC-023) and REQ-102 (its metric widened to `GET /api/settle-up`). It derives **9 new TSTs (TST-050..057, incl. TST-053b)**: the REQ-003 acceptance criteria AC1-AC6 plus the DES-010 precondition, and one performance test for REQ-102. The pyramid is unchanged; the new weight is **unit + integration** (the settle-up algorithm, a pure function) + one **performance** test. The archived sprint-1 **TST-007 / TST-008 are superseded by TST-050 / TST-051** — their definitions still describe greedy and cannot be edited (Sprint Freeze); the sprint-5 definitions replace them (REQ-003 `tested_by` updated at PRODUCE).
- **Falsifiability note (Inform, sprint 5):** TST-053 is deliberately written to **FAIL under a greedy implementation** (the AC4 counterexample). This is the first time the project's top failure class (a self-certification guard that cannot fail for its stated reason — RVW-801/941/1401/TST-047) is countered *at test-design time* rather than repaired after a review.

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| In-memory SQLite (fresh per test) | API/integration isolation | created by the test app factory |
| Members Alice/Bob/Carol | matches the card's examples | seeded in tests |
| 1,000-expense seed | REQ-102 perf measurement | generated in TST-023 |
| Two-solution ledger (balances −10/−10/+10/+10) | the DEC-024 tie-break (lexicographically smallest) | seeded in TST-053b below |

## Test Cases — Sprint 5

_Derived from the two REQs changed this sprint. TST-050/TST-051 supersede the archived sprint-1 TST-007/TST-008._

### TST-050 — Settle-up returns the exact minimum for the demo balances
- **Level:** integration
- **Validates:** REQ-003 (AC1)
- **Given/When/Then:** given balances +55.00 / -20.00 / -35.00 (90.00 by Alice + 15.00 by Bob, REQ-002 AC2), when `GET /api/settle-up` is called, then it returns exactly 2 payments in the DEC-024 order: Bob -> Alice 20.00, Carol -> Alice 35.00.
- **File:** `tests/settle-up.test.ts`
- **Supersedes:** TST-007 (archived sprint 1).

### TST-051 — Settle-up returns 3 payments for the 4-member example
- **Level:** unit
- **Validates:** REQ-003 (AC2)
- **Given/When/Then:** given +40.00 (Alice), +10.00 (Bob), -30.00 (Carol), -20.00 (Dave), when `settleUp` runs, then it returns 3 payments: Carol -> Alice 30.00, Dave -> Alice 10.00, Dave -> Bob 10.00. *(Level corrected `integration` -> `unit` at FIX — RVW-1608: the test calls the module directly, not the HTTP route; TST-050 covers the route.)*
- **File:** `tests/settle-up.test.ts`
- **Supersedes:** TST-008 (archived sprint 1).

### TST-052 — All-zero balances produce no payments
- **Level:** unit
- **Validates:** REQ-003 (AC3)
- **Given/When/Then:** given all balances 0.00, when `settleUp` runs, then it returns `[]`.
- **File:** `tests/settle-up.test.ts`

### TST-053 — The counterexample: the true minimum, not greedy's 4 (the falsifiability check)
- **Level:** unit
- **Validates:** REQ-003 (AC4)
- **Given/When/Then:** given -8.00 (Alice), -8.00 (Bob), -7.00 (Carol), +8.00 (Dave), +15.00 (Erin), when `settleUp` runs, then it returns **exactly 3** payments (e.g. Alice -> Dave 8.00, Bob -> Erin 8.00, Carol -> Erin 7.00). This test **FAILS under a greedy implementation** (which emits 4) — it is the counter-measure to the project's self-certification failure class.
- **File:** `tests/settle-up.test.ts`

### TST-053b — The tie-break picks the lexicographically smallest minimum solution
- **Level:** unit
- **Validates:** REQ-003 (AC4) + the DEC-024 tie-break (OQ-008)
- **Given/When/Then:** given balances -10.00 / -10.00 / +10.00 / +10.00 (two equally-minimal 2-payment solutions), when `settleUp` runs, then it returns Alice -> Carol 10.00 then Bob -> Dave 10.00 — the lexicographically smallest by `(from_member_id, to_member_id)`.
- **File:** `tests/settle-up.test.ts`

### TST-053c — The tie-break is scoped to the enumerated partitions (DEC-024 as narrowed)
- **Level:** unit
- **Validates:** REQ-003 (AC4) + DEC-024 as narrowed by RVW-1610
- **Given/When/Then:** given balances -6.00 (Alice/1), -4.00 (Bob/2), +5.00 (Carol/3), +5.00 (Dave/4), when `settleUp` runs, then it returns `(1→3, 500),(1→4, 100),(2→4, 400)` — the lex-smallest among the partitions the solver **enumerates**, which is NOT the true global lex-min `(1→3,100),(1→4,500),(2→3,400)`. Pins the narrowed contract so wording and behaviour cannot drift apart again.
- **File:** `tests/settle-up.test.ts`

### TST-053 canary — Greedy emits 4, the exact branch emits 3 (RVW-1621)
- **Level:** unit (falsifiability canary; not a REQ-validating test)
- **Validates:** the TST-053 falsifiability (evidence artefact)
- **Given/When/Then:** given the AC4 counterexample, a verbatim greedy settle-up emits **4** payments while `settleUp` emits **3** — making the discrimination reproducible in the repository rather than in review prose. (The TASK-006 ATDD red was structural — "Cannot find module" — so it proved ordering, not falsifiability.)
- **File:** `tests/settle-up-falsifiability.test.ts`

### TST-054 — The shown solution clears every balance
- **Level:** unit
- **Validates:** REQ-003 (AC5)
- **Given/When/Then:** given the AC4 counterexample, when the returned payments are applied, then every balance becomes 0.00 and every payment is creditor-ward and strictly positive.
- **File:** `tests/settle-up.test.ts`

### TST-055 — Above 8 non-zero balances the fallback clears all and stays bounded
- **Level:** unit
- **Validates:** REQ-003 (AC6) · **Enforces:** DES-010 (the `countNonZero` branch guard, RVW-1602)
- **Given/When/Then:** given 9 members with non-zero balances, when `settleUp` runs, then `countNonZero` selects the fallback branch, every balance clears, and the number of payments is ≤ debtors + creditors - 1; and the exact solver is never handed more than 8 items.
- **File:** `tests/settle-up.test.ts`

### TST-056 — `settleUp` fails bounded on an unbalanced input (never loops)
- **Level:** unit
- **Validates:** the DES-010 precondition (RVW-1601)
- **Given/When/Then:** given balances that do not sum to 0, when `settleUp` runs, then it throws a typed error (mapped to `500 {"error":"internal error"}` by the handler, REQ-006 AC3) within a bounded number of steps — the test asserts a **bounded failure, not a hang**.
- **File:** `tests/settle-up.test.ts`

### TST-057 — Settle-up meets REQ-102's p95 target
- **Level:** performance
- **Validates:** REQ-102 (the widened metric)
- **Given/When/Then:** given the 1,000-expense seeded dataset, when `GET /api/settle-up` is called 20 warm sequential times, then p95 ≤ 300 ms.
- **File:** `tests/settle-up-perf.test.ts`

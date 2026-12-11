---
gse:
  type: test
  sprint: 7
  branch: gse/sprint-07/integration
  traces:
    derives_from: [PLN-003, PLN-004, PLN-005, PLN-006, PLN-007]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-101, REQ-102, REQ-103]
    decided_by: [DES-012]
  status: approved
  carried_from: 6
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Test Strategy — Sprint 7 (carried over)

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-06/test-strategy.md`. It carries **only** the `## Test Strategy` and `## Test Data` sections. TST definitions stay in the sprint where they were written and are **not** carried.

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
- **Level note (Inform, sprint 6):** this sprint changes two REQs — **REQ-007** (AC8, the Settle-up section) and **REQ-103** (four → five sections) — and verifies two more. It derives **new TSTs (TST-058..062)**: three jsdom tests for AC8 (the list, the empty state, the error), one `policy` test for the dev-CSP fix (TASK-020), and one persistence test for TASK-007. The pyramid is unchanged; the weight is **unit (jsdom) + policy + integration**. TASK-007 also **re-uses** the existing persistence TSTs (TST-016/017/024).
- **Level note (Inform, sprint 7):** a **deploy + documentation** sprint. **REQ-009 added** (docs) and **REQ-101 delivered** (the deploy). It derives **one new TST (TST-063, `policy`)** — a static check that the README carries the required sections (REQ-009); the demo script is verified by reading. **REQ-101 is verified by the deploy itself**, not a unit: the server build + a `/` HTTP-200 check (the deploy's own health gate). The pyramid is otherwise unchanged; the new weight is **policy (docs)** only.

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| In-memory SQLite (fresh per test) | API/integration isolation | created by the test app factory |
| Members Alice/Bob/Carol | matches the card's examples | seeded in tests |
| 1,000-expense seed | REQ-102 perf measurement | generated in TST-023 |
| Two-solution ledger (balances −10/−10/+10/+10) | the DEC-024 tie-break (lexicographically smallest) | seeded in TST-053b below |
| Three-member flat (Alice/Bob/Carol, 90.00 + 15.00) | the AC8 settle-up list (2 payments) | seeded in TST-058 below |
| A file-backed DB under a temp DATA_DIR | TASK-007's restart persistence | created in TST-062 |

## Test Cases — Sprint 7

_Derived from the one changed REQ (REQ-009) and the deploy (REQ-101)._

### TST-063 — The README states the pitch, how to run, the live address and the limits; a demo script exists
- **Level:** policy (static content check)
- **Validates:** REQ-009 (AC1, AC2)
- **Given/When/Then:** given `README.md` at the repository root, then it contains a **pitch**, a **how-to-run** (dev + production), a **live address** (a URL, or an explicit "pending deploy" marker), and a **known-limits** section; and a **demo script** (in the README or `docs/`) lists the 5 ordered demo steps. The check reads the files; it does not call the network.
- **File:** `tests/readme.test.ts`
- **Note:** REQ-009 AC3 (the live address answers 200) is **verified at the deploy** (REQ-101's health gate), not by this static test.



---
gse:
  type: test
  sprint: 6
  branch: gse/sprint-05/integration
  traces:
    derives_from: [PLN-003, PLN-004, PLN-005]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-101, REQ-102, REQ-103]
    decided_by: []
  status: seeded
  carried_from: 5
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Test Strategy — Sprint 6 (carried over)

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-05/test-strategy.md`. It carries **only** the `## Test Strategy` and `## Test Data` sections. TST definitions stay in the sprint where they were written and are **not** carried; this sprint's `/gse:tests` will add its own TST ids (next id = highest TST number found in any sprint, archive included, + 1).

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


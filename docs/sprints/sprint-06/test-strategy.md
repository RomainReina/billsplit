---
gse:
  type: test
  sprint: 6
  branch: gse/sprint-06/integration
  traces:
    derives_from: [PLN-003, PLN-004, PLN-005, PLN-006]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-101, REQ-102, REQ-103]
    decided_by: [DEC-026]
  status: approved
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
- **Level note (Inform, sprint 6):** this sprint changes two REQs — **REQ-007** (AC8, the Settle-up section) and **REQ-103** (four → five sections) — and verifies two more. It derives **new TSTs (TST-058..062)**: three jsdom tests for AC8 (the list, the empty state, the error), one `policy` test for the dev-CSP fix (TASK-020), and one persistence test for TASK-007. The pyramid is unchanged; the weight is **unit (jsdom) + policy + integration**. TASK-007 also **re-uses** the existing persistence TSTs (TST-016/017/024).

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| In-memory SQLite (fresh per test) | API/integration isolation | created by the test app factory |
| Members Alice/Bob/Carol | matches the card's examples | seeded in tests |
| 1,000-expense seed | REQ-102 perf measurement | generated in TST-023 |
| Two-solution ledger (balances −10/−10/+10/+10) | the DEC-024 tie-break (lexicographically smallest) | seeded in TST-053b below |
| Three-member flat (Alice/Bob/Carol, 90.00 + 15.00) | the AC8 settle-up list (2 payments) | seeded in TST-058 below |
| A file-backed DB under a temp DATA_DIR | TASK-007's restart persistence | created in TST-062 |

## Test Cases — Sprint 6

_Derived from the two REQs changed this sprint (REQ-007, REQ-103) and the two TASKs that verify/repair (TASK-007, TASK-020)._

### TST-058 — The Settle-up button reveals one line per payment
- **Level:** unit (jsdom)
- **Validates:** REQ-007 (AC8)
- **Given/When/Then:** given the page with 2 payments mocked from `GET /api/settle-up` (Bob→Alice 20.00, Carol→Alice 35.00), when the user clicks **Show settle-up**, then the section lists exactly those two lines, in that order (the endpoint's order, DEC-024), with no client-side arithmetic.
- **File:** `tests/App.test.tsx` (mocks `src/api.ts`)

### TST-059 — The Settle-up section shows an explicit empty state
- **Level:** unit (jsdom)
- **Validates:** REQ-007 (AC8)
- **Given/When/Then:** given the endpoint returns `[]` (all-zero balances), when the button is clicked, then the page shows **"Nothing to settle up."** — not a blank panel.
- **File:** `tests/App.test.tsx`

### TST-060 — A settle-up API error is shown and does not crash
- **Level:** unit (jsdom)
- **Validates:** REQ-007 (AC8, AC5 error pattern)
- **Given/When/Then:** given `GET /api/settle-up` rejects with an API error message, when the button is clicked, then the page shows the API's message under the section and the rest of the page still renders (no crash).
- **File:** `tests/App.test.tsx`

### TST-061 — The dev CSP allows the Vite preamble; the production CSP is unchanged
- **Level:** policy
- **Validates:** TASK-020 (RVW-1419) — a static/asserted check
- **Given/When/Then:** given the server, when `NODE_ENV` is not production, then the CSP permits the Vite dev preamble (inline script/style), **and** when `NODE_ENV=production`, then the CSP header is byte-identical to the pre-change production value (`default-src 'self'; object-src 'none'; frame-ancestors 'none'`).
- **File:** `tests/policy.test.ts` (or `tests/dev-csp.test.ts`)

### TST-062 — Data survives a server restart (file-backed SQLite)
- **Level:** integration
- **Validates:** REQ-004 (AC2) for TASK-007
- **Given/When/Then:** given 2 expenses stored through the API in a **file-backed** DB under a temp `DATA_DIR`, when the DB is closed and re-opened (a restart), then both expenses and the balances are still present through `GET /api/expenses` / `/api/balances`.
- **File:** `tests/persistence.test.ts`
- **Note:** TASK-007 also re-uses the existing persistence tests (TST-016/017/024) for the reload / two-browser / concurrent-write criteria.



---
gse:
  type: test
  sprint: 3
  branch: gse/sprint-03/integration
  traces:
    derives_from: [PLN-002, PLN-003]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-101, REQ-102, REQ-103]
    decided_by: [DEC-001, DEC-003, DEC-009, DEC-010, DEC-011, DEC-012, DEC-014, DEC-019]
  status: approved
  carried_from: 2
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Test Strategy — Sprint 3 (carried over)

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-02/test-strategy.md`. It carries **only** the `## Test Strategy` and `## Test Data` sections. TST definitions stay in the sprint where they were written and are **not** carried; this sprint's `/gse:tests` will add its own TST ids (next id = highest TST number found in any sprint, archive included, + 1).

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

## Test Cases — Sprint 3

_Derived from REQ-007 (6 acceptance criteria) and REQ-103. Next id block: TST-033 .. TST-040 (highest existing TST id was TST-032). `unit` here = jsdom page tests; `policy` = static analysis; `e2e` = manual browser check._

### TST-033 — The page renders the three sections; members list and empty state
- **Level:** unit
- **Validates:** REQ-007 (AC1)
- **Given/When/Then:** given the page is rendered, when it loads, then the Members, Add expense and Balances headings are present; with zero members an explicit empty state is shown.
- **File:** `tests/App.test.tsx`

### TST-034 — Adding a member through the form adds it and re-reads
- **Level:** unit
- **Validates:** REQ-007 (AC2)
- **Given/When/Then:** given the members screen, when a valid name is submitted, then `addMember` is called and the list is re-read (`fetchMembers`) showing the new member; an empty or over-60-character name surfaces the API's message.
- **File:** `tests/App.test.tsx` (mocks `src/api.ts`)

### TST-035 — Adding an expense through the form stores it and updates the balances
- **Level:** unit
- **Validates:** REQ-007 (AC3)
- **Given/When/Then:** given at least one member, when a valid expense (description, amount, payer, participants) is submitted, then `addExpense` is called and the balances are re-read showing the update.
- **File:** `tests/App.test.tsx` (mocks `src/api.ts`)

### TST-036 — Balances sum to 0.00, and the zero state shows 0.00
- **Level:** unit
- **Validates:** REQ-007 (AC4)
- **Given/When/Then:** given stored expenses, when the balances render, then each member's net balance is shown and their sum is 0.00; with no expenses every balance shows 0.00.
- **File:** `tests/App.test.tsx`

### TST-037 — A refused submission shows the API's message and does not crash
- **Level:** unit
- **Validates:** REQ-007 (AC5)
- **Given/When/Then:** given the API throws `{error}` for a client-visible failure, when the form is submitted, then the page renders that message in a `role="alert"` and stays mounted.
- **File:** `tests/App.test.tsx`

### TST-038 — Displayed values are rendered as text (no HTML injection)
- **Level:** unit
- **Validates:** REQ-007 (AC6)
- **Given/When/Then:** given a member name or expense description containing `<script>…</script>`, when it is displayed, then it appears as literal text and no `<script>` element is created. (Complements the static policy check TST-021.)
- **File:** `tests/App.test.tsx`

### TST-039 — The page reaches the server only through `src/api.ts`
- **Level:** policy
- **Implements:** DES-007
- **Given/When/Then:** a static scan of `src/` finds no direct `fetch(` / `XMLHttpRequest` / `axios` usage outside `src/api.ts`.
- **File:** `tests/policy.test.ts`

### TST-040 — The page renders in a current desktop browser
- **Level:** e2e
- **Validates:** REQ-103
- **Given/When/Then:** the built page (`npm run build`, served with `NODE_ENV=production`) opens in a current Chromium/Firefox and the three sections render with data.
- **Evidence:** screenshot captured manually at REVIEW.

### TST-041 — The page lists the expenses with payer and participants
- **Level:** unit
- **Validates:** REQ-007 (AC7)
- **Given/When/Then:** given stored expenses, when the page loads, then it lists each expense with its description, amount, payer and participants.
- **File:** `tests/App.test.tsx`

## Test Data

| Dataset | Purpose | Location |
|---------|---------|----------|
| In-memory SQLite (fresh per test) | API/integration isolation | created by the test app factory |
| Members Alice/Bob/Carol | matches the card's examples | seeded in tests |
| 1,000-expense seed | REQ-102 perf measurement | generated in TST-023 |

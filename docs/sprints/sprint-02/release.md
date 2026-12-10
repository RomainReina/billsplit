---
gse:
  type: release
  sprint: 2
  branch: gse/sprint-02/integration    # merged into main at 51a1289, then deleted
  traces:
    implements: [TASK-004, TASK-005]
  status: approved
  version: "0.2.0"
  tag: "v0.2.0"
  commit: "51a1289"
  created: "2026-12-10T19:44:58Z"
  updated: "2026-12-10T19:44:58Z"
---

# Release Notes — 0.2.0

## Overview

Sprint 2 delivers the two halves of the app that were still missing after the data
foundation: **writing an expense, and reading back who owes what.** `POST /api/expenses`
stores an expense (or a repayment — the two are the same row shape) while enforcing the
5,000-expense cap atomically and answering with honest status codes; `GET /api/balances`
derives each member's net position on read, splitting unevenly-divisible amounts by largest
remainder. Both tasks were reviewed by five independent perspectives plus a devil's advocate,
and **every HIGH and MEDIUM finding from both reviews was fixed or explicitly dispositioned
before delivery.** Delivered as `v0.2.0` on `main` (`51a1289`), 51/51 tests green.

## What's New

### Features

- **Record an expense — `POST /api/expenses`** — validates the payload at the API boundary (payer is a
  member, at least one participant, amount > 0 in integer cents), stores the expense and its
  participants, and returns `201` with the stored row. A repayment is stored as an ordinary expense
  (payer = debtor, participant = creditor), so settling a debt needs no special case. (TASK-004, REQ-001, REQ-005)
- **See each member's net balance — `GET /api/balances`** — derives balances from the ledger on every
  read (nothing is stored or cached), splitting each expense equally with the remainder distributed
  by largest remainder, ties broken by member join order. Returns one row per member, always summing
  to zero for a valid ledger. (TASK-005, REQ-002, REQ-102)

### Improvements

- **The 5,000-expense cap is now enforced, and enforced atomically** — the limit was declared in
  sprint 1 but nothing applied it; it is now checked and inserted in one transaction
  (`BEGIN IMMEDIATE`), with a boundary test proving the 5,000th expense is accepted and the 5,001st
  refused. (TASK-004, REQ-001 AC5, DES-005) — *advisor ticket #2*
- **Honest status codes** — a malformed JSON body now answers `400 {"error":"invalid JSON body"}` and
  an oversized one `413 {"error":"request body too large"}` instead of both being masked as `500`.
  Fixed literals only: no attacker-supplied bytes are ever echoed. (TASK-004, REQ-006, DES-003/DES-004)
  — *advisor ticket #3*
- **Balances are derived, never stored** — the design forbids a persisted balance or a cache, so a
  balance can never drift from the ledger it came from. (TASK-005, DES-001/DEC-003)

### Bug Fixes

- **A latent requirement defect, present since sprint 1** — REQ-001 AC3 stated a repayment's
  attribution backwards ("Alice +20.00, Bob −20.00"), which contradicted REQ-002 AC1's own
  convention (positive = in credit; the payer is credited). It survived unnoticed because the test
  that would have caught it (TST-014's balances half) was deferred. Corrected at a Gate;
  `Bob +20.00 / Alice −20.00`. (DEC-015) — no implementation change was needed.
- **A test asserted two opposite signs for the same scenario** — `test-strategy.md`'s TST-014 still
  carried the inverted attribution after REQ-001 and TST-032 were corrected, so the approved set
  contradicted itself. Corrected, and TST-032 wired into REQ-001's `tested_by`, the Traceability
  Matrix and the Coverage Map. (RVW-942/943/967)
- **An overstated guarantee in three places** — the balances module header, the route comment and the
  design contract all claimed the balances "sum to exactly 0 by construction", while the code silently
  skips a payer or participant that is not a known member. Narrowed to *"for a valid ledger (every
  referenced member exists)"*, with the four layers that enforce the precondition named. (RVW-1004)

## Breaking Changes

None. `v0.2.0` is additive: no route changed signature, no data migration is required, and the
`sprint-1` schema is unchanged.

| Change | Migration Steps |
|--------|-----------------|
| —      | —               |

## Quality Summary

| Metric               | Value     |
|----------------------|-----------|
| Test coverage        | 98.8% statements / 92.85% branches (measured on the TASK-004 branch; the balances module is not separately instrumented) |
| Tests passed         | **51/51** (11 files) on `main` at `v0.2.0` |
| Review findings open | **0 HIGH / 0 MEDIUM.** 13 LOW remain open, listed under Known Issues |
| Health score         | 8.3 (at delivery; refreshed by /gse:deliver Step 9.3) |
| Security findings    | **0 HIGH.** Design security pass: 5 MEDIUM (4 amended into DES-004/DES-005, 1 filed as TASK-016), 2 LOW. Both reviews: no security HIGH |

## Known Issues

| Issue | Severity | Workaround |
|---|---|---|
| **RVW-941 — an atdd oracle was amended after its red commit.** The TST-032/TST-014 acceptance test was rewritten with `--amend` in place of a successor commit, so **no commit on the delivered history contains the shipped assertion in a red state.** The correction is real and the assertion is falsifiable (verified by break-and-run), but the standalone red evidence is gone. | MEDIUM *(record integrity)* | The re-derivation and the violation are recorded in the test header, in `TCP-006` (per run: sha × oracle version × failure mode) and in the fix log. The amend was **not** undone — rewriting it would change a SHA that four other artefacts cite (RVW-806). |
| The **E2E level is deferred** — no Docker daemon in this environment, and TST-018's subject (the deployed container) does not exist until TASK-007/`/gse:deploy`. TST-018 and TST-024 are unexecuted. | MEDIUM | Per **DEC-007**. Recorded in the strategy's E2E section; the level is deferred, not failing. |
| **REQ-003 asserts a different settle-up rule than the design implements** — the capability states the *exact* minimum (DEC-006) while its acceptance criteria and TST-007/008 still describe the *greedy* walk. REQ-003 is `reviewed`, not `approved`. | MEDIUM | **TASK-013** re-takes the decision and realigns REQ-003, the design, TST-007/008 and TASK-006 together (advisor ticket #1). No `settle-up` endpoint ships in this release. |
| **13 LOW findings remain open** — RVW-902, 904, 905, 921, 944, 945, 946, 963, 964, 966, 983, 984, 985 (e.g. `TST-023` asserts only that the route answers, not that the answer is correct; the perf test measures at 1,000×3 rather than the cap's 5,000×50). | LOW | No workaround needed; carried in `review.md`. |
| **`server/errors.ts` extraction** deferred (RVW-765) — a structural refactor, belongs in a task. | LOW | — |
| The **member** path is not transactional and refuses a 51st member with `409` where the design now requires `400` (RVW-504/507). | LOW | **TASK-016** (pool). |
| **No story for a member leaving the flat** — raised by the user while adjudicating RVW-1004. | LOW | **TASK-017** (pool) — a requirement to design later, not a patch. The accounting answer is already recorded: a recorded expense is a fact, its split is frozen, a departure is settled by a repayment. |
| **This sprint ran over budget and absorbed two unbudgeted fix cycles.** The plan reads 4/4 pts, but TASK-004's review cycle (5 commits) and TASK-005's fix pass (4 commits) each cost a full activity and booked **0 complexity points** — so the velocity trend this data feeds is optimistic. | INFO | Recorded in `plan.yaml risks[4]`, `coherence.scope_changes`, and in `plan-summary.md`; DEC-013 records the accepted 4/3 over-budget envelope. |
| **Delivered unreviewed?** No — every delivered TASK was reviewed (5 perspectives + devil's advocate) and none was delivered through a pre-flight Override. | — | — |

## Dependencies

No dependency changes this sprint.

| Dependency | Version | Change |
|------------|---------|--------|
| express | ^5.1.0 | unchanged |
| vitest | ^4.0.0 | unchanged |
| supertest | ^7.1.0 | unchanged |

## Installation / Upgrade

```bash
npm ci              # install
npm run test:run    # 51/51 tests
npm run build       # vite build + tsc
PORT=3000 npm start # or: npm run dev
```

The API listens on `0.0.0.0:$PORT` (default `3000`). Data lives in SQLite under `DATA_DIR`,
so an in-place upgrade keeps existing expenses and members.

## Contributors

- **Romain Reina** — product owner and driver
- **GSE-One** — agent (orchestrator, 5 review perspectives, devil's advocate, coach, audit)

## Sprint History

| Sprint | Goal | Items Completed |
|--------|------|-----------------|
| 1 | Data foundation: members API, expense model, validation | 3 (TASK-001, TASK-002, TASK-003) |
| 2 | Write path and balances: the add-expense endpoint (cap + error contract) and derived net balances | 2 (TASK-004, TASK-005) — 2 review passes, 2 fix passes |

---
gse:
  id: TCP-006
  type: test-campaign
  title: "TASK-005 — GET /api/balances: derived balances and largest-remainder splits"
  sprint: 2
  status: done
  created: "2026-12-10"
  author: agent
  traces:
    derives_from: [TASK-005]
    implements: [REQ-002, REQ-102, DES-001]
    decided_by: [DEC-001, DEC-002, DEC-003]
---

# Test Campaign TCP-006 — TASK-005

## Command and scope

`npm run test:run` (vitest) in the TASK-005 worktree `.worktrees/sprint-02-feat-balances`,
branch `gse/sprint-02/feat/balances`, at commit `6c46296`.

## Result

```
 Test Files  8 passed (8)
      Tests  29 passed (29)
```

`npm run typecheck` clean. **TST-023 (performance) run 5× consecutively, 5/5 green** — the
1,000-expense seed plus warm-up and 21 requests completes in ~0.45 s, far under the 300 ms p95
budget, so it was shipped as specified rather than declared flaky.

*(29 = the 19 pre-existing on `integration` + 10 new. This branch does not contain TASK-004's
endpoint or the fix commits — those live on their own branches — so the integration tests seed
through the persistence layer rather than `POST /api/expenses`.)*

## Red-first evidence — qualified per run (RVW-1001)

**The claim this section used to make was unqualified, and one of its two runs cannot be recovered.** Per run: commit × oracle version × failure mode.

| Run | Commit | Oracle as it existed then | Failure | What it proves |
|---|---|---|---|---|
| 1 | `dd96017` (the **original** red commit; reachable **only via reflog** — amended into `95f6393`) | TST-032 asserting the *inverted* AC3 (`Alice +2000`) | `Cannot find module '../server/balances'`; API/perf `expected 404 to be 200` | **Ordering only** — a missing symbol, not a failing assertion |
| 2 | working tree, pre-commit | a deliberately wrong `balances.ts` stub (later deleted) | value mismatches: `{Alice:-12000,…}` vs `{Alice:6000,…}` (TST-004); `[333,333,333]` vs `[334,333,333]` (TST-006) | The assertions fail **on values**, not on absence |
| 3 | `6c46296` (post-implement) | the **amended** oracle `95f6393` | **break-and-run**: `base + (index < remainder ? 1 : 0)` → `base` ⇒ `expected [333,333,333] to deeply equal [334,333,333]` | The shipped assertion is **falsifiable** |

**Two qualifications the earlier text omitted:**

- **The route-level sum assertion was added *in the amendment* and was never red.** `git diff dd96017 95f6393 -- tests/` shows it did not exist in the original oracle. It is **post-red by construction** — falsified by run 3 (the break-and-run), not by run 2.
- **The mis-citation is corrected here, not in the commit.** `95f6393`'s message says *"TST-004/REQ-001 AC3 should be corrected in a successor"* — **TST-004 is the equal-split test**; the AC3 test is **TST-014 / TST-032**. The message is **not amended** (RVW-806's own rule: cited SHAs must stay stable), so this line is the correction. And it is recorded plainly: **no commit on this branch contains the shipped assertion in a red state** — run 1 was red but against a *different* oracle.

## Coverage

| Level | Tests |
|---|---|
| Unit (new) | TST-004 (one equal split), TST-005 (two expenses, sum 0), TST-006 (largest remainder, ties by join order) + edge cases |
| Integration (new) | TST-032 / TST-014 balances half (a stored repayment), the `[{ member_id, name, balance_cents }]` contract |
| Performance (new) | TST-023 (p95 ≤ 300 ms on 1,000 expenses) |
| Carried, still green | TST-001, TST-002, TST-010, TST-011, TST-012, TST-015 (DB layer), TST-019, TST-020 (`balances.ts` keeps the DB out — the policy test passes), TST-021 |

## Notes and limitations — one REQUIRES A DECISION

- **REQ-001 AC3 contradicts REQ-002 AC1, and this task implemented the AC1-consistent rule.**
  REQ-002's convention is net position (Alice pays 90 → **+60**). Applying that one rule to AC3's
  repayment row (payer Bob, sole participant Alice) yields **Bob +2000 / Alice −2000** — Bob owed
  Alice, he repaid, so his debt falls and her credit falls. AC3 states the opposite (**Alice +20 /
  Bob −20**), which reads as cash flow under a net-position sign convention. The implementation
  follows the uniform rule and TST-032's expectation was corrected in-test. **CORRECTED EVERYWHERE
  SINCE — DEC-015, taken at the /gse:review Gate as the user's choice: REQ-001 AC3, test-strategy
  TST-014 and TST-032 now all read Bob +2000 / Alice −2000.** The requirement-level correction was
  made at a Gate rather than forced with a special case (which would break AC1 and the sum-0
  invariant). A latent defect since sprint 1, visible only now that the balances assertion exists.
- **Assumptions not pinned by a REQ/DES:** participant join order = member id ascending for the
  remainder tie-break (DEC-001 + `db.ts` ordering); output row order follows `listMembers`;
  expenses referencing a non-member id are dropped defensively; `Balance` type lives in `balances.ts`;
  `[]` for a zero-member store vs `[{…, 0}]` once members exist.
- **Scope Reconciliation:** all deltas aligned (every file traced to the task's declared set); no Gate.

## Environment (RVW-1006)

_Added because RVW-790 requested exactly this block one task earlier, and it was not carried forward. Without it, no reader can judge whether a run represents the shipped system._

- **Node:** **v26.13.1** on every run here — **not the shipped runtime.** The `Dockerfile` builds `node:22-alpine` and `engines` allows `>=22.13.0` (RVW-809).
- **OS / arch:** linux x64. REQ-101 targets linux/**arm64** — unverified (TST-018 deferred, DEC-007).
- **Coverage:** **not measured on this branch** (`@vitest/coverage-v8` was missing until the group-A fix on the *other* branch, RVW-785). Across the merged tree the figure is 98.8% statements / 92.85% branches.
- **Version-fragility specifically checked (RVW-1006):** `server/balances.ts` calls **no Node API at all** — `Map`, `Math.floor`, `%`, spread + `sort` only — so it is **not** version-fragile between Node 22 and 26. Recorded as a negative result so the next reader need not re-audit it. What *is* runtime-bound is REQ-102's only evidence: a wall-clock `p95 ≤ 300 ms` measured on Node 26 in a dev worktree.

## Post-fix run — the TASK-005 fix pass

_Not a canonical campaign of its own; recorded here so the numbers in `backlog.yaml → TASK-005.test_evidence` are traceable._

- **Command:** `npx vitest run` in `.worktrees/sprint-02-feat-balances`, **after** the fix branch was fast-forward-merged (`df3fe84`).
- **Result: 34/34 passing, 8 files** (29 before — the `29/29` above is the produce-time canonical run).
- **+5 assertions:** `TST-006b` (1000/7 — remainder 6), `TST-006c` (1002/5 — n > 3), the `n = 0` guard, the re-derived repayment-settles-to-zero test (RVW-941), and `TST-020b` (the purity boundary).
- **Falsifiability of the new assertions, verified by break-and-run (the RVW-781/782/783 class):** prepending `import express from "express";` to `server/balances.ts` fails `TST-020b` (1 failed | 3 passed); skipping the participant debit fails `TST-004`, `TST-032/TST-014` and the re-derived settlement test (6 failed | 7 passed). Both reverted; suite green again.

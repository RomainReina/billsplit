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

## Red-first evidence — and why it is stronger than the usual run

The first red run (no module) was `Cannot find module '../server/balances'` / `expected 404 to be 200`.
That proves only **ordering**, so two stronger checks were added:

1. **Value-level red against a deliberately wrong stub** — a plausible-but-wrong `server/balances.ts`
   produced `{Alice:-12000,…}` vs `{Alice:6000,…}` (TST-004), `[333,333,333]` vs `[334,333,333]`
   (TST-006) and payer-sign failures. The assertions failed **on values**, not on a missing symbol.
   The stub was deleted before the test commit.
2. **Break-and-run on the real module** — `shares.set(id, base + (index < remainder ? 1 : 0))` changed
   to `shares.set(id, base)`, dropping the remainder cent. TST-006 failed exactly:
   `AssertionError: expected [ 333, 333, 333 ] to deeply equal [ 334, 333, 333 ]`. Reverted immediately.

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
  follows the uniform rule and TST-032's expectation was corrected in-test; **REQ-001 AC3, TST-014
  and test-strategy TST-032 still carry the inverted attribution and must be corrected** — a
  requirement-level fix, deliberately not forced with a special case (which would break AC1 and the
  sum-0 invariant). A latent defect since sprint 1, visible only now that the balances assertion exists.
- **Assumptions not pinned by a REQ/DES:** participant join order = member id ascending for the
  remainder tie-break (DEC-001 + `db.ts` ordering); output row order follows `listMembers`;
  expenses referencing a non-member id are dropped defensively; `Balance` type lives in `balances.ts`;
  `[]` for a zero-member store vs `[{…, 0}]` once members exist.
- **Scope Reconciliation:** all deltas aligned (every file traced to the task's declared set); no Gate.

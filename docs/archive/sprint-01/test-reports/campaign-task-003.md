---
gse:
  id: TCP-003
  type: test-campaign
  title: "TASK-003 expense validation — campaign"
  sprint: 1
  status: done
  created: "2026-12-10"
  author: agent
  traces:
    derives_from: [TASK-003]
    implements: [REQ-001]
    validates: [REQ-001]
---

# Test Campaign TCP-003 — TASK-003 (expense validation)

Command: `npm run test:run` + `npm run typecheck` (worktree `.worktrees/sprint-01-feat-validation`).

## Result

| | |
|---|---|
| Test files | 4 passed (4) |
| Tests | **12 passed (12)** — 3 example + 3 members + 1 expenses + 3 validation + 2 page |
| Typecheck | clean |

## Coverage vs strategy

- TST-002 (validation accept / reject / boundaries) — **pass**.
- `server/validation.ts`: `validateExpense` rejects amount ≤ 0, non-integer, "100", > 100000000, empty/over-long description, unknown payer, zero/duplicate/unknown participants; accepts amount 1 & 100000000, description 200 (DES-003).

## Evidence

- Failing-first commit `f61d855` (module missing).
- Green commit `3874286` (`server/validation.ts`).
- TASK-003 `test_evidence.status: pass`.

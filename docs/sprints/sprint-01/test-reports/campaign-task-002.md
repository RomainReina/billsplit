---
gse:
  id: TCP-002
  type: test-campaign
  title: "TASK-002 expense tables — campaign"
  sprint: 1
  status: done
  created: "2026-12-10"
  author: agent
  traces:
    derives_from: [TASK-002]
    implements: [REQ-001]
    validates: [REQ-001]
---

# Test Campaign TCP-002 — TASK-002 (expense tables and participants)

Command: `npm run test:run` + `npm run typecheck` (worktree `.worktrees/sprint-01-feat-expense-model`).

## Result

| | |
|---|---|
| Test files | 3 passed (3) |
| Tests | **9 passed (9)** — 3 example + 3 members + 1 expenses + 2 page |
| Typecheck | clean |

## Coverage vs strategy

- TST-015 acceptance test (REQ-001 storage) — **pass**.
- Descriptor: `expenses` + `expense_participants` tables, `PRAGMA foreign_keys = ON`, `addExpense` writes participants in one transaction (REQ-004 AC3 / DES-002).

## Evidence

- Failing-first commit `3be21de` (acceptance test, 1 failing).
- Green commit `4818358` (tables + functions).
- TASK-002 `test_evidence.status: pass`.

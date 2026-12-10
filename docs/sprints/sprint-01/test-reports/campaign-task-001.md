---
gse:
  id: TCP-001
  type: test-campaign
  title: "TASK-001 members API — campaign"
  sprint: 1
  status: done
  created: "2026-12-10"
  author: agent
  traces:
    derives_from: [TASK-001]
    implements: [REQ-005]
    validates: [REQ-005]
---

# Test Campaign TCP-001 — TASK-001 (members API)

Command: `npm run test:run` + `npm run typecheck` (in worktree `.worktrees/sprint-01-feat-members`).

## Result

| | |
|---|---|
| Test files | 2 passed (2) |
| Tests | **8 passed (8)** — 3 example + 3 members + 2 page |
| Typecheck | clean (`tsc` x2) |
| Duration | 1.69s |

## Coverage vs strategy

- TST-011 (members round-trip), TST-012 (empty-name 400) — **pass** (acceptance tests, REQ-005).
- Existing example tests — still pass (members added additively; example removed in the UI task, TASK-008).

## Evidence

- Failing-first commit `7f7ca69` (acceptance test, 3 members tests failing 404).
- Green commit `4927b08` (members table + routes).
- TASK-001 `test_evidence.status: pass`.

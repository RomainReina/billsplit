---
gse:
  type: alignment
  sprint: 1
  status: done
  created: "2026-12-10"
---

# Alignment — Sprint 1 (end-of-sprint REQ ↔ TST / design check)

## Summary

7 active requirements carried into sprint 2; 0 added, 0 changed, 0 retired this consolidation pass. Traceability check **clean** — no REQ id lost, every `must` REQ has at least one TST, every TST points at an existing active REQ.

## Requirements ↔ Tests

| REQ | Priority | Tests (declared) | Notes |
|-----|----------|------------------|-------|
| REQ-001 add expense | must | TST-001, 002, 003, 014, 015, 022 | TST-014/022 (HTTP) land with TASK-004 (sprint 2) |
| REQ-002 balances | must | TST-004, 005, 006 | code lands with TASK-005 (sprint 2) |
| REQ-003 settle-up | must | TST-007, 008, 009 | REQ updated to **exact** (DEC-006); code with TASK-006 |
| REQ-004 persistence | must | TST-016, 017, 024 | code with TASK-007 |
| REQ-005 members | must | TST-010, 011, 012, 013 | TST-013 (HTTP) with TASK-004 |
| REQ-101 one container | must | TST-018 | E2E level deferred (DEC-007) |
| REQ-102 balances perf | should | TST-023 | with TASK-005 |

**No problem found.**

## REQ id guard

**No REQ id lost: OK.**

## Design overview changes

- `validation.ts` documented as a pure boundary helper (RVW-215/302).
- Security headers + uniform error contract added to the architecture overview.

## Carried open questions

- None pending.

## Next-sprint starting files

- `docs/sprints/sprint-02/reqs.md`, `design.md`, `test-strategy.md` seeded (`carried_from: 1`).

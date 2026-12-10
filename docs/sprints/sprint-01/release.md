---
gse:
  type: release
  sprint: 1
  version: v0.1.0
  tag: v0.1.0
  commit: 0d519ad
  created: "2026-12-10"
  traces:
    implements: [TASK-001, TASK-002, TASK-003]
---

# Release — Sprint 1 (v0.1.0)

## Overview

Sprint 1 delivers the **data foundation** of BillSplit on the course `webapp-ts` stack (one container, Express + `node:sqlite`): the members API, the expense data model (tables + participants), and the expense validation rules — plus the review-driven hardening. 19/19 tests pass.

## What's New

### Features
- **Members API** — add and list flatmates as data (`GET/POST /api/members`) — TASK-001, REQ-005.
- **Expense storage** — `expenses` + `expense_participants` tables, transactional writes, FK enforcement — TASK-002, REQ-001.
- **Expense validation** — typed, bounded rules (amount 1..100000000, description ≤ 200, payer/participants must be members) — TASK-003, REQ-001.

### Improvements
- Review-driven hardening: bounded row caps (≤ 50 members), security headers (CSP/nosniff/Referrer-Policy), uniform `500 {"error":"internal error"}` contract, pure `validateExpense`, single-query `listExpenses`, DB `CHECK` constraints, restrictive DB-file perms, deterministic participant order — RVW-210..229.
- Policy suite (TST-019/020/021) and `@vitest/coverage-v8` added.

### Bug Fixes
- None — first release.

## Quality Summary

| | |
|---|---|
| Tests passed | **19/19** (unit, integration, policy) |
| Coverage | instrumented (dep installed); not yet reported |
| Review findings open | 1 (RVW-218, MEDIUM — deferred to sprint 2) |
| Health score | 8.5 |
| Security findings | H1/H2 accepted via DEC-004/DEC-005; bounded caps now enforced |

## Known Issues

- **RVW-218** — route-level TST-013/022 (invalid-expense 400 + ledger unchanged over HTTP) deferred to sprint 2 with TASK-004.
- **E2E level deferred** for sprint 1 (DEC-007) — TST-018 needs a running container (TASK-007 / `/gse:deploy`).
- The app is **public and unauthenticated** (DEC-004) — records are world-readable/writable; type only **fictitious** data (deleted after the course).
- The starter `items` entity/route is still present (to be removed with the ledger UI in TASK-008).

## Sprint History

- Sprint 1 goal: *data foundation — members API, expense model, validation.* **3/3 tasks delivered.**

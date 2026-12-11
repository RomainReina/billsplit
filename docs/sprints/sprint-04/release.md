---
gse:
  type: release
  sprint: 4
  version: "0.4.0"
  tag: v0.4.0
  commit: 39ecab0
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-022]
    implements: [REQ-008, REQ-102]
    decided_by: [DES-009, DEC-021, DEC-022]
---

# Release v0.4.0 — Sprint 4

## Overview
Sprint 4 delivered **the per-expense split**: every expense on the page now lists its participants and **each one's share** — computed **server-side**, using the same largest-remainder rule as the balances. It also reconciled a design drift (the page is four sections, DEC-022) and tightened the money-rule guarantee (a real, non-evadable test).

## What's New

### Features
- **TASK-022 — the per-expense split** (REQ-008): each expense shows a header line (`meal: 50.00 — paid by Alice for Alice, Bob, Carol`) plus one line per participant with their share (`Alice 16.67`). [REQ-008]
- The share is a new **additive `shares[]` field on `GET /api/expenses`**, computed by `splitExpense()` beside `balances.ts` (DES-009 / DEC-021) — **one money rule**, so the split can never disagree with the balances.

### Improvements
- `docs/plan.md` resequenced (S4 = the split, S5 = settle-up, S6 = persistence/README/debt).
- The "three sections" design drift (RVW-1405/1425) reconciled — **DEC-022** records four sections; REQ-103 + the page comment updated.

## Quality Summary

| Metric | Value |
|---|---|
| Tests | **68 / 68** (14 files) |
| Coverage | `src` 63.2% stmts (min 60%) |
| Review (TASK-022) | 0 CRITICAL + 1 HIGH + 11 MEDIUM + 12 LOW — the HIGH and all 11 MEDIUM **fixed** |
| Review findings open | 12 LOW (carried) |
| Health | 6.3 |
| Security findings | 1 LOW (bounded response amplification; no confidentiality impact) |

## Known Issues
- The **settle-up** display is still unsupported (TASK-013 + TASK-006 → sprint 5).
- **`npm run dev` renders blank** under the server CSP (production works) — TASK-020.
- Sprint-3's 16 MEDIUMs remain carried (TASK-021).
- **12 LOW** review findings carried (RVW-1513..1524); notable: the currency symbol (RVW-1522), the bounded response amplification (RVW-1521).
- Accessibility deferred to TASK-012.
- Delivered with the recorded **branch-only** deviation (DEC-020); PREVIEW skipped by user choice.

## Sprint History
- **Sprint 4 goal:** show each expense's per-person split. **1 TASK delivered** (TASK-022, 2 pts) — full budget.

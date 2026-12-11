---
gse:
  type: release
  sprint: 3
  version: "0.3.0"
  tag: v0.3.0
  commit: d3e5bff
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-008]
    implements: [REQ-007, REQ-103]
    decided_by: [DEC-019, DEC-020]
---

# Release v0.3.0 — Sprint 3

## Overview
Sprint 3 delivered **the first BillSplit page** (TASK-008): a single scrollable React page with four sections — **Members** (list + add-member form), **Add expense**, **Expenses** (list), **Balances** — wired to the existing Express API. It is the product's first user-visible surface, after two sprints of server work.

## What's New

### Features
- **TASK-008 — the first BillSplit page** (REQ-007): the member list with an add-member form; an add-expense form (description, amount, payer, participants); the expenses list; and the live balances (which sum to 0.00). [REQ-007]
- The page reaches the server **only** through `src/api.ts` (DES-007, machine-enforced by TST-039) and **re-reads after each mutation** (DES-008).
- Every displayed value is a **React text node** (DES-006 / REQ-007 AC6) — no raw-HTML injection API.
- Browser-compatibility baseline (REQ-103).

### Improvements
- `docs/plan.md` reconciled: sprint 2 marked done (v0.2.0); sprint 3 = the first page; the earlier re-sequencing recorded.

## Quality Summary

| Metric | Value |
|---|---|
| Tests | **59 / 59** (11 files) |
| Coverage | `src` 62.85% stmts (min 60%); App.tsx 92.95%; api.ts 0% (mocked) |
| Review (TASK-008) | 1 CRITICAL + 3 HIGH + 17 MEDIUM + 16 LOW — the CRITICAL and 3 HIGH fixed |
| Review findings open | 16 MEDIUM + 16 LOW (carried) |
| Health | 5.5 |
| Security findings | 0 HIGH/MEDIUM (2 LOW) |

## Known Issues
- The **settle-up** display is not available (TASK-006 unbuilt) — the demo covers members → add expense → balances.
- **`npm run dev` renders blank** under the server CSP (Vite's inline dev preamble is blocked); the **production build** (`npm run build` + `NODE_ENV=production npm start`) works. Untracked as a defect (RVW-1419).
- 16 MEDIUM review findings carried (traceability docs, `src/api.ts` tests, AC5 expense-path tests, in-scope UX items).
- Accessibility deferred to TASK-012.
- Delivered with a recorded process deviation: PRODUCE ran branch-only (DEC-020).
- TASK-014 / TASK-015 remain `deferred` (their content shipped in v0.2.0; the advisor issues are closed).

## Sprint History
- **Sprint 3 goal:** the first BillSplit page. **1 TASK delivered** (TASK-008, 2 pts) — full budget.

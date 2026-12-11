---
gse:
  type: release
  sprint: 5
  version: "0.5.0"
  tag: v0.5.0
  commit: 7e9dd2d
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-006, TASK-013]
    implements: [REQ-003, REQ-102]
    decided_by: [DES-010, DEC-023, DEC-024, DEC-025]
---

# Release v0.5.0 — Sprint 5

## Overview
Sprint 5 delivered **the settle-up engine**: `GET /api/settle-up` returns the transfers that clear everyone's balances — the **exact minimum** when a flat is small (≤ 8 members with a non-zero balance), a **bounded greedy fallback** beyond. Before building it, the sprint **re-took the settle-up rule itself** (TASK-013), resolving advisor ticket #1: the requirement had promised an "exact minimum" (DEC-006) while its own acceptance criteria, the design and its tests still described greedy — and its cost was never bounded. The rule is now **DEC-023** (exact ≤ 8, greedy beyond), its output is deterministic (**DEC-024**), and the whole contract is aligned across REQ-003, DES-010, the tests and `intent.md`.

## What's New

### Features
- **TASK-006 — the settle-up endpoint** (REQ-003): `GET /api/settle-up` → `[{from_member_id, to_member_id, amount_cents}]`, computed by a pure `server/settle-up.ts` beside `balances.ts` (DES-010) — **one money rule** with the balances. [REQ-003, REQ-102]
  - **Exact minimum** when ≤ 8 members have a non-zero balance (a bounded search over zero-sum partitions), **bounded greedy fallback** beyond (≤ debtors + creditors − 1 payments).
  - **Deterministic output** — the lexicographically smallest payment list, sorted by `(from_member_id, to_member_id)` (DEC-024).
- **TASK-013 — the settle-up rule re-taken** (REQ-003): DEC-023 replaces DEC-006's unconditional-exact rule (unbounded cost) with the bounded one; REQ-003 was re-written (AC4 = the RVW-211 counterexample that **fails under greedy**), REQ-102's metric was widened to include the new endpoint, `intent.md` was aligned, and the archived TST-007/008 were superseded by TST-050/051. **Advisor ticket #1 answered.**

### Improvements
- The archived **TST-007/008 superseded** by sprint-5 TSTs (they still described greedy and the pre-DEC-024 order; frozen, so superseded rather than edited).
- A **falsifiability canary** committed (`tests/settle-up-falsifiability.test.ts`, RVW-1621): greedy provably emits 4 on the counterexample while the exact branch emits 3 — the first time this project's recurring "a guard that cannot fail for its reason" defect was countered with a **reproducible artefact**.
- `docs/plan.md` sequencing holds: S5 = settle-up ✓, S6 = persistence/README/debt.

## Quality Summary

| Metric | Value |
|---|---|
| Tests | **79 / 79** (17 files) |
| Coverage | 98.0% stmts / 98.7% lines (min 60%) |
| Review (TASK-006 + TASK-013) | 0 CRITICAL + 1 HIGH + 5 MEDIUM + 10 LOW — the HIGH and all 5 MEDIUM **fixed** |
| Review findings open | 10 LOW (this sprint) + 16 carried sprint-3 MEDIUM (TASK-021) |
| Health | 6.9 (was 6.5 — `requirements_coverage` rose as REQ-003 gained code) |
| Security findings | 2 LOW (the exact branch is bounded only by the constant; no `Cache-Control`, API-wide) |

## Known Issues
- The **settle-up *screen*** is still unsupported — this sprint delivers the **engine** (the endpoint); the visible "Settle-up" section on the page is a separate future task (deferred from REQ-007). On `localhost:3000` the endpoint is reachable at `/api/settle-up` but there is **no UI panel** for it yet.
- **`npm run dev` renders blank** under the server CSP (production works) — TASK-020.
- The **> 8 fallback** branch has no dedicated timing test (RVW-1619, LOW) — its payment-count bound is asserted by TST-055.
- **DEC-024 was narrowed** at FIX (RVW-1610): the output is the lex-smallest among the partitions the solver **enumerates**, not among all minimum solutions (a within-group-ambiguous case can admit a lex-smaller multiset the solver does not generate). A true global lex-min remains a possible future refinement.
- 10 LOW review findings carried (RVW-1611..1619, 1623).
- Sprint-3's 16 MEDIUMs remain carried (TASK-021); sprint-4's 12 LOWs carried.
- Accessibility deferred to TASK-012.
- Delivered with the recorded **branch-only** deviation (DEC-020) and the **commits-on-main** drift (DEC-025); PREVIEW skipped (API-only sprint).

## Sprint History
- **Sprint 5 goal:** settle-up — re-take the rule, then build the endpoint. **2 TASKs delivered** (TASK-013 2 pts + TASK-006 1 pt) — full 3/3 budget.

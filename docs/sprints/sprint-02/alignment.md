---
gse:
  type: alignment
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    decided_by: []                     # no REQ id-guard override was recorded this consolidation
  status: done
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-10T20:02:46Z"
---

# Alignment — Sprint 2

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-03/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure                          | Count |
|----------------------------------|-------|
| REQs active (end of sprint)      | 8     |
| REQs added this sprint           | 1     |
| REQs changed this sprint         | 2     |
| REQs retired this sprint         | 0     |
| TSTs added this sprint           | 8     |

- **REQs active (8):** REQ-001, REQ-002, REQ-003 (`reviewed`, pending the TASK-013 re-take), REQ-004, REQ-005, REQ-006, REQ-101, REQ-102. No REQ was retired.
- **Added (1):** REQ-006 — the honest-status API error contract (advisor ticket #3 / DEC-010).
- **Changed (2):** REQ-001 — AC5 cap boundary added (DEC-009) and AC3's repayment attribution corrected at TASK-005; **REQ-003** — status lowered `approved → reviewed` while its rule is re-taken (DEC-008/TASK-013).
- **TSTs added (8):** TST-025..TST-031 (the seven declared at `/gse:tests`, implementing the cap boundary and the error contract) plus **TST-032** (the repayment-balances half of REQ-001 AC3, created during the TASK-005 work). No TST was retired.

_Feature slugs inferred during carry-over (REQs that had none):_ **none** — every REQ already carries a feature slug (add-expense, balances, settle-up, persistence, members, api-errors, deployment).

## Requirements ↔ Tests

_Findings of the `traceability` check (`project-audit.py --check traceability`), run 2026-12-10T20:02:10Z (audit v0.2.0, Phase 1 deterministic)._

**No problem found.** The check returned `findings: []` — no REQ id disappeared from the carried `reqs.md`, every active `must` REQ has at least one TST, and every TST points at an existing, active REQ.

## Design overview changes

_Changes this sprint to the carried-over overview sections of design.md, one line each._

- **Architecture Overview** — added the bounded error handler (status-only 4xx passthrough, fixed literals) to `server/app.ts` and the atomic cap path (`BEGIN IMMEDIATE` … `COMMIT`, `PRAGMA busy_timeout`) to `server/db.ts`; the security-header middleware now registers **before** the body parser (RVW-701).
- **Component Diagram** — unchanged in shape; the Persistence and Balances/error boundaries are the same.
- **Interface Contracts** — the Expenses API gained the `413` and `415` paths and the capacity-`400` case; the Balances API invariant was narrowed to *"sums to 0 for a valid ledger"* (RVW-1004).
- **Data Model** — no change (sprint 2 added no table and no column).
- **Shared State** — no change.
- **Technology Choices** — no change.

## Carried open questions

_Open questions still `status: pending`, carried into the next sprint's reqs.md / design.md._

| OQ ID  | Question                 | From file   |
|--------|--------------------------|-------------|
| —      | _None pending_           | —           |

_All sprint-2 questions (OQ-003, OQ-004, OQ-005) were resolved at `/gse:design`; their answers and consequences live in `docs/sprints/sprint-02/reqs.md → ## Open Questions` and are not carried._

## REQ id guard

No REQ id lost: OK

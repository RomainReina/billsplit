---
gse:
  type: alignment
  sprint: 5
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-005]
    implements: [REQ-003, REQ-102]
---

# Alignment — Sprint 5

## Summary

| Measure | Count |
|---|---|
| REQs active (end of sprint) | 11 |
| REQs added this sprint | 0 |
| REQs changed this sprint | 2 |
| REQs retired this sprint | 0 |
| TSTs added this sprint | 10 |

- **REQs active (11):** REQ-001..008, REQ-101, REQ-102, REQ-103. No REQ was retired.
- **Added (0):** none — this sprint re-took a rule, it added no new requirement.
- **Changed (2):** **REQ-003** — the settle-up rule re-taken (DEC-023): exact minimum when ≤ 8 non-zero balances, bounded greedy fallback beyond; capability + AC1-AC6 re-written (AC4 = the RVW-211 counterexample that fails under greedy); status `reviewed` → `approved`. **REQ-102** — its Metric widened to include `GET /api/settle-up`.
- **TSTs added (10):** TST-050 .. TST-057 + TST-053b/TST-053c (the route integration test, the exact-branch units, the AC4 counterexample, the enumerated-partition tie-break pin, the fallback, the precondition); TST-050/051 **supersede** the archived TST-007/008. Plus a non-REQ falsifiability canary.

## Requirements ↔ Tests

_Findings of the `traceability` check (`project-audit.py --check traceability`), run 2026-12-11._

**No problem found.** No REQ id disappeared from the carried `reqs.md`; every active `must` REQ has at least one TST; every TST points at an existing, active REQ.

## Design overview changes

- The **Settle-up API interface contract** now states the exact-minimum / bounded-fallback rule and the deterministic order (DES-010, DEC-023/024), replacing the "greedy … NOTE: contradicted" text.
- The **Component Diagram** names `settle-up.ts` beside `balances.ts`.
- `intent.md` line 26 aligned (no longer "greedy").
- A sprint-5 `## Security Notes` records RVW-1601/1602 (both folded in).

## Carried open questions

- **None pending.** OQ-008 (the deterministic tie-break of the minimum solution) was raised at REQS and resolved at DESIGN (DES-010 / DEC-024).

## REQ id guard

No REQ id lost: **OK**

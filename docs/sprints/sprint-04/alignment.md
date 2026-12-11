---
gse:
  type: alignment
  sprint: 4
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-004]
    implements: [REQ-008, REQ-102]
---

# Alignment — Sprint 4

## Summary

| Measure | Count |
|---|---|
| REQs active (end of sprint) | 10 |
| REQs added this sprint | 1 |
| REQs changed this sprint | 1 |
| REQs retired this sprint | 0 |
| TSTs added this sprint | 8 |

- **REQs active (10):** REQ-001..008, REQ-101, REQ-102, REQ-103. No REQ was retired.
- **Added (1):** REQ-008 — the per-expense split (`expense-split`, Must; the user's request).
- **Changed (1):** REQ-102 — its Metric widened to include `GET /api/expenses` (with the `shares` field).
- **TSTs added (8):** TST-042 .. TST-049 (splitExpense unit ×3, a single-participant case, the API `shares` integration, the POST-shape test, the page's per-participant lines, the one-source-of-truth policy guard, and the widened REQ-102 perf test).

## Requirements ↔ Tests

_Findings of the `traceability` check (`project-audit.py --check traceability`), run 2026-12-11._

**No problem found.** No REQ id disappeared from the carried `reqs.md`; every active `must` REQ has at least one TST; every TST points at an existing, active REQ.

## Design overview changes

- The **Expenses API interface contract** now carries the `shares` field on GET and states the POST shape (RVW-1506).
- **DEC-022** supersedes the "three sections" text (RVW-1405/1425) — the page is four sections; REQ-103 and the page comment updated.

## Carried open questions

- **None pending.** OQ-007 (the share-exposure shape) was raised at REQS and resolved at DESIGN (DES-009 / DEC-021).

## REQ id guard

No REQ id lost: **OK**

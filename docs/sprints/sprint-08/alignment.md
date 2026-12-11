---
gse:
  type: alignment
  sprint: 8
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-008]
    implements: [REQ-007, REQ-008]
---

# Alignment — Sprint 8

## Summary

| Measure | Count |
|---|---|
| REQs active (end of sprint) | 12 |
| REQs added this sprint | 0 |
| REQs changed this sprint | 0 |
| REQs retired this sprint | 0 |
| TSTs added this sprint | 3 |

- **REQs active (12):** REQ-001..009, REQ-101, REQ-102, REQ-103. No REQ retired or changed — a **fix** sprint.
- **TSTs added (3):** TST-064 (the `src/api.ts` client — RVW-1407), TST-065 (the loading state — 1410), TST-066 (client validation — 1412).

## Requirements ↔ Tests

_Findings of the `traceability` check (`project-audit.py --check traceability`), run 2026-12-11._

**No problem found.** No REQ id disappeared; every active `must` REQ has a TST; every TST points at an existing, active REQ.

## Design overview changes

- The **Quality Coverage Matrix** now cites **REQ-008** (its exact-sum / one-money-rule is a Reliability attribute) — RVW-1517.
- `server/balances.ts` gained the shared **`orderedSplit()`** helper (RVW-1519).

## Carried open questions

- **None pending.**

## REQ id guard

No REQ id lost: **OK**

## Notes

- The fixed findings live in the **frozen** sprint-3/4 archives; recorded by commit + `review_findings_fixed` (Sprint Freeze).
- `review_findings_open` 16 → 3 (residual test/process items).

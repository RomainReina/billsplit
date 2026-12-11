---
gse:
  id: TCP-008
  type: test-campaign
  title: "Sprint 5 test campaign — TASK-006 (the settle-up endpoint)"
  sprint: 5
  branch: gse/sprint-05/feat/settle-up
  status: done
  created: "2026-12-11"
  author: agent
  traces:
    derives_from: [TASK-006, TASK-013]
    implements: [REQ-003, REQ-102]
    tested_by: [TST-050, TST-051, TST-052, TST-053, TST-053b, TST-053c, TST-054, TST-055, TST-056, TST-057]
    decided_by: [DEC-023, DEC-024]
---

# Test Campaign — Sprint 5 (TCP-008)

Command: `npm run test:run` on `gse/sprint-05/feat/settle-up` (after the fix commit `8a40e6d`).

## Result

| Metric | Value |
|---|---|
| Test files | 17 |
| Tests | **79 passed / 79** |
| Typecheck | clean (`tsc`, run by the build) |
| Coverage | 98.0% stmts · 98.7% lines (all files); `settle-up.ts` 98.6% lines (line 60 = the unreachable greedy-bound guard) |
| Coverage minimum (config) | 60% — met |

## Levels run

- **integration**: TST-050 (the `GET /api/settle-up` route, black-box HTTP) — pass.
- **unit**: TST-051..TST-056 + TST-053b/TST-053c on the `settleUp` module — pass. (TST-051 corrected `integration` → `unit` at FIX, RVW-1608.)
- **performance**: TST-057 (`GET /api/settle-up` p95 ≤ 300 ms over 20 warm requests on a 1,000-expense seed) — pass.
- **falsifiability canary** (not a REQ-validating TST): `tests/settle-up-falsifiability.test.ts` — greedy emits 4, exact emits 3 (RVW-1621). Pass.

## Notes

- `test_evidence: pass` on TASK-006 (77/77 at PRODUCE; 79/79 after FIX) and TASK-013 (same suite) reflects this campaign.
- Regression delta vs sprint 4 (68/68, 14 files): +11 tests / +3 files, fully accounted (TST-050..057 + TST-053c, and the falsifiability canary).
- The `> 8` fallback branch has no dedicated timing test (RVW-1619, LOW, open); its payment-count bound is asserted by TST-055.

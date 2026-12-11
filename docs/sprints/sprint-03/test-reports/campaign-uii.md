---
gse:
  id: TCP-007
  type: test-campaign
  title: "Sprint 3 test campaign — TASK-008 (the first BillSplit page)"
  sprint: 3
  branch: gse/sprint-03/feat/ui
  status: done
  created: "2026-12-11"
  author: agent
  traces:
    derives_from: [TASK-008]
    implements: [REQ-007, REQ-103]
    tested_by: [TST-033, TST-034, TST-035, TST-036, TST-037, TST-038, TST-039, TST-040, TST-041]
    decided_by: [DEC-019]
---

# Test Campaign — Sprint 3 (TCP-007)

Command: `npm run test:run` on `gse/sprint-03/feat/ui` (frozen review SHA `652f595`).

## Result

| Metric | Value |
|---|---|
| Test files | 11 |
| Tests | **59 passed / 59** |
| Typecheck | clean (`npm run typecheck`) |
| Coverage (`--coverage.include='src/**'`) | 62.85% stmts · 48.88% branch — `App.tsx` 92.95%, `api.ts` 0% (mocked, RVW-1407) |
| Coverage minimum (config) | 60% — met |

## Levels run

- **unit** (jsdom page tests): TST-033, TST-034, TST-035, TST-036 (×2), TST-037, TST-038, TST-041 — all pass.
- **policy** (static analysis): TST-039 (the `src/api.ts` boundary) + the carried TST-020/020b/021 — all pass.
- **e2e** (manual): TST-040 — REQ-103 browser check. Evidence: the production build renders under the CSP (verified by HTTP + the served asset bundle); a screenshot exists (`docs/ui-screenshot.png`, untracked). **Status: pending** — captured manually, not automated.

## Notes

- The `test_evidence` on TASK-008 (`status: pass`) reflects this campaign.
- `src/api.ts` is exercised only through the mocked boundary, so it reports 0% — a coverage-attribution gap (RVW-1407), not a missing behaviour.
- Regression delta vs sprint 2 (51/51): +8, fully accounted (the two starter-screen tests replaced by the page; TST-039/041 added).

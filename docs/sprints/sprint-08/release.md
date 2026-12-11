---
gse:
  type: release
  sprint: 8
  version: "0.8.0"
  tag: v0.8.0
  commit: 5170504
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-021, TASK-023]
    implements: [REQ-007, REQ-008]
    decided_by: [DEC-030]
---

# Release v0.8.0 — Sprint 8

## Overview
Sprint 8 was the **review-debt sprint**: it cleared the carried findings from sprints 3–4 (the page's UX/accessibility set, the `src/api.ts` coverage gap, traceability and doc drifts) and added the tests that prove them. No new user-facing feature — a **hardening release**.

## What's New

### Improvements
- **TASK-021 — the sprint-3 MEDIUM set** (page UX/accessibility), 10 findings fixed: a **loading state** (RVW-1410), **friendly error copy** (1411), **client-side validation** (1412), **`aria-busy` + `role="status"`** (1413), a **failed-refresh message** (1414), **error↔field links** (1415), **≥3:1 control borders** (1416), **integer-cents input parsing** (1417), the **payer default recorded** (1420), the **"Add member" button renamed** (1433).
- **TASK-023 — `src/api.ts` client tests + the sprint-4 LOWs** (5 findings): the client layer is now **tested for real** (8 tests, RVW-1407); one **`orderedSplit()` helper** drives the per-expense shares and the balances (RVW-1519 — the "one money rule" coupling is explicit); the **share line is a right-aligned column** (1522); the **Quality Coverage Matrix cites REQ-008** (1517); stale comments fixed (1520).
- **+10 tests** (TST-064/065/066); 87 → **97**.

## Quality Summary

| Metric | Value |
|---|---|
| Tests | **97 / 97** (21 files) |
| Coverage | ~98% stmts / lines (min 60%) — `src/api.ts` covered for the first time |
| Review | no new review this sprint (a fix sprint); the fixes target the sprint-3/4 findings |
| Review findings open | **16 → 3** (the carried sprint-3 MEDIUMs largely closed; 3 residual test/process items) |
| Health | see `status.yaml` |
| Security | no new surface; the CSP unchanged |

## Known Issues
- **3 residual findings** (RVW-1408/1409/1418/1421-class): a manual screenshot, an AC re-approval note, a process/self-certification item — test/process, not code.
- The fixed findings live in the **frozen** sprint-3/4 archives; their resolution is recorded by commit + `review_findings_fixed` (Sprint Freeze — the archives are not edited).
- **Over-policy budget** (4/4 vs the 3-pt policy) — accepted as DEC-030.
- Carried: the deprecated duplicate deploy app (trainer cleanup); sprint-4/5/7 LOW remainders; accessibility beyond the sprint-3 items (TASK-012); the state-on-`main` drift (DEC-025).
- Sprint-7's two LOWs still tracked (RVW-1812..1820).

## Sprint History
- **Sprint 8 goal:** clear the carried review debt. **2 TASKs delivered** (TASK-021 2 pts + TASK-023 2 pts) — 4/4 (over-policy, DEC-030).

---
gse:
  type: plan-summary
  id: PLN-007
  sprint: 7
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-007]
    implements: [REQ-101, REQ-009]
---

# Sprint 7 — Plan Summary (PLN-007)

_Read-only archive (written by `/gse:deliver`)._

## Goal
Sprint 7 — put the demo online and document it: deploy BillSplit to a public address (advisor #5) and write the README + demo script.

## Mode / Budget
- Mode: full
- Budget: total **3** / consumed **3** / remaining **0**

## Tasks Delivered
| Task | pts | status |
|---|---|---|
| TASK-025 — first deploy → https://miniproject-v05.gse.streamtex.org (persistent /data) | 2 | delivered (v0.7.0) |
| TASK-009 — README + 5–7 min demo script | 1 | delivered (v0.7.0) |

## Activity Flow
- **completed:** collect, assess, plan, reqs, design, tests, produce, review, fix, deliver
- **skipped:** preview (no UI task)

## Scope Changes
- None to the task set.
- The deploy used the **instructor's placeholder id first** (`learnerv05`), then switched to **`v05`** at FIX (RVW-1801/1803/1807) once the course tool rejected the placeholder for `/data` persistence.

## Coherence
- No blocking alerts. Findings ≥ MEDIUM at REVIEW → **FIX inserted** into `workflow.pending` (Step 1.2).
- Process deviations: **branch-only** (DEC-020/025); the **state-on-`main` drift** recurred (the docs branch carried stale sprint-7 state, reconciled at DELIVER); a **duplicate Coolify app** was created by the id change (retained, documented — no per-app delete).

## Risks (carried / resolved)
- **Resolved:** the deploy's build risk (it built healthy first try); TASK-009's "live address" dependency on TASK-025 (deploy ran first).
- **Resolved at FIX:** REQ-004 AC2 persistence on the deployed app (switch to `v05`).
- **Carried:** the deprecated duplicate app; sprint-6's waived review (DEC-029); the sprint-3/4/5 LOW/MEDIUM sets; accessibility (TASK-012).

## Outcome Metrics (calibration data)

| Metric | Value |
|---|---|
| Velocity | 3 / 3 pts — 100% of the policy budget |
| Findings density | 20 findings (2 HIGH + 9 MEDIUM + 9 LOW) on 3 pts (~6.7 per pt) — a docs/deploy sprint; the 2 HIGH are both the recurring self-certification class |
| Review rounds | 1 (4 perspectives + devil's advocate; app-code perspectives N/A) |
| Fix rounds | 1 (2 HIGH + 9 MEDIUM fixed) |
| P16 counters at close | `consecutive_acceptances` 1 (inferred); `pushback_dismissed` 0 — counters still unwritten |
| Fresh signal | The recurring "a guard/claim that cannot fail for its stated reason" class **recurred twice** (TST-063's live-address check; REQ-004's persistence claim on the deployed app) — and both were caught by the review, not by the sprint's own tests. The first **online** release nonetheless shipped, and the demo runs from a URL. |

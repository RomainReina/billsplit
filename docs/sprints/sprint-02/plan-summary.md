---
gse:
  id: PLN-002                          # inherited from .gse/plan.yaml — preserves P6 traceability
  type: plan-summary
  sprint: 2
  status: done                         # always `done` — archived at delivery
  created: "2026-12-10T13:03:05Z"
  updated: "2026-12-10T19:46:05Z"
  traces:
    derives_from: [TASK-004, TASK-005]
---

# Sprint 2 — Plan Summary

**Goal:** Sprint 2 — write path and balances: the add-expense endpoint (enforcing the 5,000-expense cap and the DES-003 error contract) and derived net balances.
**Mode:** full | **Budget:** 4 pts (4 consumed, 0 remaining) — planned at 4 against the 3-pt policy, the over-budget envelope accepted as DEC-013
**Period:** 2026-12-10T13:03:05Z → 2026-12-10T19:46:05Z

## Tasks

| TASK | Description | Complexity | Final Status |
|------|-------------|-----------|--------------|
| TASK-004 | Add-expense endpoint (absorbs the expense cap and the error contract) | 3 | **delivered** |
| TASK-005 | Net balances (`GET /api/balances`) | 1 | **delivered** |

_Generated from `backlog.yaml` sprint items._

## Activity Flow

| # | Activity | Completed | Notes |
|---|----------|-----------|-------|
| 1 | collect | 2026-12-10T12:35:30Z | sprint-2 opening inventory — 46 files, 19 tracked artefacts |
| 2 | assess | 2026-12-10T12:44:41Z | gap analysis — 8 goals: 1 covered / 2 partial / 1 at risk / 4 uncovered; 0 new tasks |
| 3 | plan | 2026-12-10T13:03:05Z | PLN-002; 3 advisor tickets accepted (TASK-013..015); sprint split (Split A) |
| 4 | reqs | 2026-12-10T13:23:57Z | REQ-001 modified (cap boundary, AC5); REQ-006 added; REQ-003 → `reviewed`; 11 analyst findings routed |
| 5 | design | 2026-12-10T13:49:01Z | OQ-003/004/005 resolved; DES-004 + DES-005 (DEC-011/012); security pass (0 HIGH, 4 MEDIUM amended) |
| 6 | preview | 2026-12-10T13:58:37Z | static API + data preview (no UI surface); variant Gate + UX pass skipped on their sanctioned paths |
| 7 | tests | 2026-12-10T14:02:53Z | TST-025..031 added; TST-SPEC pass → RVW-601..610 (1 HIGH, 6 MEDIUM, 3 LOW) |
| 8 | produce | 2026-12-10T15:20:00Z | BOTH tasks: TASK-004 (red 6554b34, code 22e172e) and TASK-005 (red 95f6393, code 6c46296) |
| 9 | review | 2026-12-10T14:25:00Z | **TASK-004** — out of sequence by operator choice; 37 findings (1 HIGH, 16 MEDIUM, 20 LOW) |
| 10 | review | 2026-12-10T15:26:21Z | **TASK-005** — 25 findings (1 HIGH RVW-941, 7 MEDIUM, 17 LOW) + the devil's advocate's 5 MEDIUM / 2 LOW |
| 11 | fix | 2026-12-10T15:04:39Z | **TASK-004** — groups A/B/C/D on `gse/sprint-02/fix/rvw-701`; 1 HIGH + 16 MEDIUM resolved |
| 12 | fix | 2026-12-10T18:25:22Z | **TASK-005** — 4 commits on `gse/sprint-02/fix/rvw-941`; 1 HIGH + 4 MEDIUM resolved, RVW-961 declined (DEC-016) |
| 13 | deliver | 2026-12-10T19:46:05Z | merged to `main` (51a1289), tagged **v0.2.0** |

**Skipped:** none — `plan.yaml.workflow.skipped: []`. Two order deviations were deliberate and recorded (review-before-produce for TASK-005; the sprint was produced out of sequence at the operator's choice).

## Scope Changes

| Timestamp | Trigger | Description | Budget impact |
|---|---|---|---|
| 12:44:41Z | assess | 0 new tasks; 4 backlog-hygiene defects flagged (traces.implements, artefact_type, RVW-218 anchor) | 0 |
| 13:03:05Z | advisor-tickets | 3 advisor tickets accepted (TASK-013/014/015, 4 pts); sprint split — TASK-004 + TASK-005 now, TASK-013 + TASK-006 deferred | +4 |
| 13:55:24Z | tactical-replan | TASK-004 re-estimated 2 → 3 pts (atomic cap, typed sentinel, busy_timeout, DES-004 hardening, REQ-006 TSTs); sprint 2 accepted over budget → 4/3 (DEC-013) | +1 |
| 14:20:00Z | operator-choice | REVIEW of TASK-004 before PRODUCE of TASK-005 — the user's explicit choice; a second review pass followed | 0 |
| 14:25:00Z | review | 37 findings → `fix` inserted at the head of `workflow.pending`; TASK-004 → `fixing` | 0 |
| 15:04:39Z | tactical-replan | LATE-RECORDED re-sequencing: sprint 3 = TASK-008 UI + TASK-009 README (2 pts); TASK-013 + TASK-006 → sprint 4 | +1 (sprint 4) |
| 18:25:22Z | fix | TASK-005 fix pass: 1 HIGH + 4 MEDIUM resolved, RVW-961 declined (DEC-016); no task added or removed | 0 pts (effort understated) |

## Coherence

**Alert raised:** `over-budget` — sprint 2 planned at 4 pts against `complexity.budget_per_sprint: 3` (DEC-013, accepted by the user at the `/gse:design` close). **Not resolved; accepted.** The sprint closed at exactly 4/4 consumed.

**Not raised, but true and worth the archive:** the sprint absorbed **two unbudgeted fix cycles** (TASK-004's 5 commits, TASK-005's 4) that each cost a full activity and booked **zero complexity points**. The budget check reads a clean `4/4` for a sprint that ran considerably more than 4 points of work. Recorded in `risks[4]` below so this is not later read as a clean 3-pt sprint.

## Outcome Metrics (calibration data)

| Metric | Value | Formula / source |
|--------|-------|------------------|
| velocity_points | 4 consumed / 4 planned · 3 per policy | `plan.yaml.budget` `{total 4, consumed 4, remaining 0}` vs `config.complexity.budget_per_sprint: 3` — **133% of the policy budget** |
| findings_per_point | **17.3** (69 findings ÷ 4 pts) | `review.md` totals: TASK-004 37 (1/16/20) + TASK-005 32 (1/12/19) ÷ `plan.yaml.budget.consumed` 4. *(Excludes the separate review passes: REQS 11 (RVW-401..411), design security 7 (RVW-501..507), TST-SPEC 10 (RVW-601..610) — with those, ~97 findings.)* |
| review_rounds | **2** | occurrences of `review` in `plan.yaml.workflow.completed` |
| fix_rounds | **2** | occurrences of `fix` in `plan.yaml.workflow.completed` |
| pushback_dismissed_at_close | 0 | `status.yaml → pushback_dismissed` at delivery |
| consecutive_acceptances_at_close | 1 | `status.yaml → consecutive_acceptances` at delivery (P16; **an inferred repair** — see the record-correction observations) |
| da_escalations | **0 focused-review escalations**; 2 devil's-advocate review passes | `fix_attempts_on_current_symptom` never reached the intermediate threshold (3); the devil's advocate ran inside both `/gse:review` passes (RVW-801..809, RVW-1001..1007) |

**Calibration note for COMPOUND Axe 2.** Two falsifiable claims in this sprint's records did not hold, and both were caught by a reader other than the agent that wrote them: RVW-801 (`"no vacuous test"` — three of the eleven assertions could not fail) and RVW-941 (`"red first"` — the shipped oracle was never red, because the test was amended in place). DEC-013's own review trigger — *"a rising finding count is the signal that this trade was mispriced"* — **fired**: 27 findings in sprint 1, 37 in sprint 2 on a single task.

## Risks

| Risk | Likelihood | Mitigation |
|------|-----------|-----------|
| Runway: the backlog grew from the course's declared 9 pts to ~14 pts (3 advisor tickets + 4 pts `could` debt), i.e. ~5 sprints at 3 pts/sprint | High | Decide at sprint-4 planning whether the course allows the extra sprints, or trim/defer TASK-010..012 (4 pts) |
| TASK-006's 1-pt estimate holds only if TASK-013 chooses a *bounded* settle-up rule; unbounded exact would push TASK-006 to 2-3 pts and re-open the sprint-4 budget | Medium | TASK-013 re-takes the decision and sizes TASK-006 before sprint 4 is planned |
| `docs/plan.md` labelled the Product work as sprint 3 — **SUPERSEDED** by the re-sequencing recorded 2026-12-10T15:04:39Z (sprint 3 = TASK-008 + TASK-009; TASK-013/TASK-006 → sprint 4) | Resolved | The re-sequencing is now in `coherence.scope_changes`; `docs/plan.md` was refreshed and landed on the integration path |
| Sprint 4 = TASK-013 (2 pts) + TASK-006 = 3 pts, and 4 if TASK-013 picks an unbounded rule — the DEC-013 over-budget trade repeated by design rather than absorbed | Medium | Size sprint 4 only AFTER TASK-013's rule is chosen |
| **Recorded FIX effort:** two fix cycles cost full activities and 0 complexity points, so `plan.yaml`'s "consumed" understates the sprint's real cost | **Confirmed** (it happened twice) | This entry — so a 2-cycle fix sprint is not later read as a clean 3-pt sprint |
| TASK-008 (UI) and TASK-009 (README) have no REQ-side reference at all | High | The UI's requirement trace must be established at the sprint-3 REQS |

## Notes

This is a read-only archive artefact. The living sprint plan was `.gse/plan.yaml` (now `status: completed`). Use this summary for human reference, COMPOUND process-deviation analysis, and sprint history.

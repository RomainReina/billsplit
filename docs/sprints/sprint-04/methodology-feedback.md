---
gse:
  type: methodology-feedback
  sprint: 4
  status: exported
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-022]
---

# Methodology Feedback — Sprint 4 (local export)

## Summary
Four themes from five observations. The dominant one is now unmistakable: **for the fourth sprint running, the project's highest-severity finding was a self-certification defect** — a guard that reports coverage it does not have. Route: **local export only**.

## Themes

### 1 — A non-falsifiable guard was the sprint's HIGH (fourth sprint running) (HIGH)
- **Observation.** `TST-047` — the only structural guard for the "one definition of money" decision (DES-009/DEC-021) — greps `src/` for four literal tokens (`splitExpense|splitEqually|largest remainder|remainder%`). A genuine client-side duplicate written the natural way (`Math.floor(amount / n)` + `amount % n`) matches none of them, so the test stays green while the exact duplicate DEC-021 exists to prevent is introduced. This is the **same failure class** as RVW-801 (a false "no vacuous test" certification), RVW-941 (an amended red oracle) and RVW-1401 (a test asserting the opposite of its AC) — one per sprint.
- **Source.** `docs/sprints/sprint-04/review.md` RVW-1501; the sprint-2/3 compound.md/status.yaml notices.
- **Proposed improvement.** The recurring signal is not a single test but a **review-time control**: at `/gse:review` (or `/gse:tests` Step 7.5), require that every *structural* guard (a policy/architecture test) declare **what failure it can detect** and be challenged by the devil's advocate for a plausible evasion — the same way an AC is challenged for falsifiability. Four sprints of evidence say a name-grep guard will otherwise ship.

### 2 — The "0 HIGH" in-activity passes stay unverified until /gse:review (MEDIUM)
- **Observation.** REQS, DESIGN, PREVIEW and now the sprint-4 TESTS each closed a "0 HIGH" pass produced and dispositioned by the same agent in the same activity; the independent `/gse:review` pass has found the top defect **every** sprint (RVW-1101..1210 style hygiene; RVW-1401 CRITICAL; RVW-1501 HIGH).
- **Source.** The sprint-3 and sprint-4 review.md files; the in-activity pass notes.
- **Proposed improvement.** Label an in-activity "0 HIGH" explicitly as *provisional (self-certified)* in the activity close, so downstream readers do not treat it as independently verified. (Carried from sprint 3's feedback, theme 1 — and now backed by a second sprint of evidence.)

### 3 — An asymmetric contract can be introduced without a shape test (MEDIUM)
- **Observation.** DES-009 added `shares` to `GET /api/expenses` only; `src/api.ts` widened one `Expense` type used by **both** `fetchExpenses()` and `addExpense()`, so the create path's declared type promised a field its response did not carry (RVW-1502). No test pinned either shape, so the lie went unnoticed until review.
- **Source.** `review.md` RVW-1502/1507; the fix (TST-049).
- **Proposed improvement.** When a TASK changes one verb of a shared resource contract, `/gse:tests` should require a **shape test on every affected verb** (GET *and* POST), not just the changed one — a cheap, generic guard against asymmetric contracts.

### 4 — Sanctioned skips quietly drop a declared NFR measurement (LOW)
- **Observation.** PREVIEW was skipped (user choice) and Scope Reconciliation was skipped (no `activity_start_sha`, the branch-only deviation DEC-020). REQ-103's declared **Measurement** — "the jsdom render test **plus one manual check in a browser at PREVIEW**" — was therefore not performed for the page that changed this sprint, while `plan.yaml` asserted the result would show at `:3000` with no evidence on file (RVW-1523).
- **Source.** `review.md` RVW-1523; `plan.yaml` workflow.skipped + the produce note.
- **Proposed improvement.** When a skip removes a step that an *approved requirement* names in its Measurement, the skip should require an explicit DEC (or a recorded substitute measurement), not just a `workflow.skipped` reason line. And Scope Reconciliation should record a baseline even under `branch-only`, so the P6 control is not silently disabled (carried from DEC-020).

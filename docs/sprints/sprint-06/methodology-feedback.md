---
gse:
  type: methodology-feedback
  sprint: 6
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [PLN-006]
    decided_by: [DEC-025, DEC-027, DEC-028]
---

# Methodology Feedback — Sprint 6

## Summary
Sprint 6 delivered the demo-completing features (the Settle-up screen, the dev-CSP fix, the persistence verification) but exposed two methodology weaknesses: the **state-on-`main` drift** (DEC-025) struck twice more — a feature branch cut from a lagging integration branch, and `.gse/` state diverging per branch — and the sprint shipped **unreviewed** (DEC-027/028), which then **froze** before the owed review could be recorded. Two themes, both MEDIUM.

## Theme 1 — The state-on-`main` drift (MEDIUM, systemic)
- **Observation.** Sprint-6's planning artefacts were committed **directly on `main`** (record-only is sanctioned by the guardrail). Two consequences hit in PRODUCE: (a) `gse/sprint-06/integration` sat **11 commits behind `main`**, so the first feature branch carried **sprint-5's** `.gse/` files (`PLN-005`, status `completed`); (b) each feature branch, cut from the same base, edited the state independently, so `plan.yaml`'s budget read **1**, **2**, and **3** on the three branches. Both were caught and reconciled (a single authoritative state write on the integration branch), but only after the fact.
- **Source refs.** DEC-025; sprint-6 produce commits; the two findings in `plan-summary.md` (PLN-006). Also the coach's earlier `process_deviation` advise (sprint-5 close).
- **Proposed improvement.** Close it structurally: set `git.strategy` to match actual practice and install an **active `protect_main` hook** (or a sprint-opening preflight that verifies the integration branch against `main`). Confirm the gap via `/gse:audit --auto` (T30). *A deviation re-recorded every sprint is a config that no longer matches practice.* A project-level rule worth adding to the methodology: **a feature branch must be cut from a state-synced base** — the drift silently gave a branch stale state and only the agent noticed.

## Theme 2 — The review-gate bypass (MEDIUM)
- **Observation.** The user chose to deliver sprint 6 **without a review**; the Override worked as designed (the guardrail **stopped and asked**, the DEC recorded the reason, the release notes carry the caveat). But the sprint then **froze** at delivery, so the *owed* review could no longer be written against it — the **deferral silently became a permanent skip** when the review was offered post-delivery. The project lost a sprint's **findings density** (the calibration series now has a hole).
- **Source refs.** DEC-027 (deferred → skip), DEC-028 (deliver-unreviewed Override); `plan-summary.md` PLN-006 Outcome Metrics ("findings density: not measured"); `release.md` (the unreviewed caveat).
- **Proposed improvement.** (1) A **`deliver-unreviewed` health penalty** in `ai_integrity`, so the choice has a visible cost. (2) Require the review to be **run or permanently waived −before− the freeze** — i.e., resolve the deferral at PRODUCE/DELIVER time, not after, so a deferral cannot convert into a loss. The guardrail is right; the *timing* of its exit is what leaks.

## Calibration note
- **P16 pushback thresholds (3/5/8): still never fired (6 sprints)** — the counters remain unwritten; the constants are empirically unvalidated for this project.
- **Findings density: not measured this sprint** — the 6-sprint series has a designed-in hole (no review ran).

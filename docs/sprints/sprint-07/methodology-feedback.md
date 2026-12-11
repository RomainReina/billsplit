---
gse:
  type: methodology-feedback
  sprint: 7
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [PLN-007]
    decided_by: [DES-012, DEC-029]
---

# Methodology Feedback — Sprint 7

## Summary
Sprint 7 shipped the first **online** release (deploy + README) and the review caught **2 HIGH — the same self-certification class that has now recurred for 7 sprints** (a met claim that isn't, and a test that certifies an address it cannot check). Two tooling weaknesses surfaced: the deploy identifier has **no early validation** (a placeholder passes `detect`/`preflight`/`deploy-app` but fails `tutor data`, late and silent), and the **state-on-`main` drift** recurred. Three themes, two MEDIUM.

## Theme 1 — The self-certification class recurred twice in one sprint *(MEDIUM)*
- **Observation.** (a) **RVW-1802** — TST-063's live-address assertion (`/https:\/\/[a-z0-9.-]+\.gse\.streamtex\.org|pending/i`) passes for *any* `*.gse.streamtex.org` string or the literal word "pending", so a wrong/dead address certifies green; REQ-009 AC3 had **no real check**. (b) **RVW-1801** — REQ-004 AC2 (restart persistence) stayed `approved` and DES-012 claimed the DB *"survives redeploys"* while the **deployed app had no `/data`** (the identifier was rejected), so the claim was false of the shipped artefact. Both are the class recorded since RVW-801/941/1401/TST-047 — and both were caught by `/gse:review`, **never** by the sprint's own tests.
- **Source refs.** RVW-1801, RVW-1802; `docs/sprints/sprint-07/review.md`; DES-012; TST-063.
- **Proposed improvement.** Move the review's hard-won rule **upstream into the TESTS strategy** as a checklist item: *"every acceptance criterion asserting a met/verified state must have a check that FAILS when the state is not met (a real fetch, a real persistence round-trip, not a substring match)."* TST-063 was written *after* the sprint-5 lesson and still fell into the class — which shows the lesson must be mechanical (a checklist), not remembered.

## Theme 2 — The deploy identifier has no early validation *(MEDIUM)*
- **Observation.** The trainer's `.env` carried the **placeholder** `DEPLOY_USER=learnerv05`. It passed `deploy.py detect`, `subdomain` (sanitized to a plausible FQDN), `preflight`, and `deploy-app` — producing a **healthy app** — and only `tutor data` rejected it (*"DEPLOY_USER must be v + your two-digit number"*). So the failure was **late and silent**: the app looked correct but had **no persistent `/data`**, and honouring the fix created a **second app** and changed the public URL twice.
- **Source refs.** `tutor data` output; `.gse/deploy.json` (two apps); DEC-029-adjacent churn; RVW-1801/1803/1807.
- **Proposed improvement.** Validate `DEPLOY_USER` in **`deploy.py detect`/`preflight`** against the learned `vNN` pattern (the same rule `tutor data` applies) — surface it **before** the first app is created. A one-line check would have saved a duplicate app and two URL changes.

## Theme 3 — The state-on-`main` drift (recurrence) *(LOW)*
- **Observation.** The docs branch was cut from `main` and carried **stale sprint-7 state**; the review also flagged (`RVW-1814`) that `status.yaml` (`current_phase: LC01`, `activity_history` = collect/assess/plan, a sprint-6 `health` block) disagreed with `plan.yaml`/`backlog.yaml`. This is the **fourth** sprint to pay the DEC-025 cost.
- **Source refs.** DEC-025; RVW-1814; the DELIVER reconciliation.
- **Proposed improvement.** Keep the structural fix on the table (`git.strategy` matching practice + an active `protect_main` hook, via `/gse:audit --auto`); or, cheaper, have the orchestrator **verify the state files agree** (phase/history/health vs the activity just run) at each activity close — `RVW-1814` is exactly what such a check would catch.

## Calibration note
- **P16 pushback thresholds (3/5/8): never fired (7 sprints)** — counters unwritten; unvalidated.
- **Findings density:** S6 *not measured* (DEC-029 waived review); **S7 = 6.7/pt** (20 findings on 3 pts).

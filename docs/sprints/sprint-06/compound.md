---
gse:
  type: compound
  sprint: 6
  branch: gse/sprint-06/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-006]
    implements: [REQ-007, REQ-004, REQ-103]
    decided_by: [DES-011, DEC-026, DEC-027, DEC-028]
---

# Capitalization — Sprint 6

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over.

## Axe 1: Project Capitalization

### What Went Well
- **The demo is now complete end-to-end.** The Settle-up section (TASK-024) is the last visible panel the demo script needs; `npm run dev` renders again (TASK-020); persistence is verified (TASK-007). `main` @ v0.6.0.
- **ATDD held on the two real features.** TST-058/059/060 (the Settle-up section) and TST-061 (the CSP) were written first and **seen failing for the right reason** ("no region named Settle-up"; "no `unsafe-inline`") — then built green. This is the discipline that worked in sprint 5, repeated here.
- **TASK-020's fix is honest by construction:** the dev CSP loosens *only* in dev, and TST-061 **pins the production header byte-for-byte** — the exact risk the plan named, now guarded.
- **The persistence verification found the honest answer:** TASK-007 was already implemented (sprint 1), so the deliverable is the **missing regression test** — *test-after*, no code invented to justify the point.

### What Could Be Improved
- **Two state-management findings consumed real effort** (both the cost of DEC-025's "state on `main`" drift): (a) feature branches were cut from a **lagging integration branch** — the first carried **sprint-5's** `.gse/` files; (b) the **`.gse/` state diverged per feature branch** (the sprint budget read **1, 2, 3** on three branches). Both were caught and reconciled, but only after the fact.
- **The sprint was delivered UNREVIEWED** (DEC-027/028). Its quality claims are **agent-certified only** — the first sprint in six with no independent check, in a project whose recurring defect is exactly self-certification.
- **Reviews vs delivery ordering:** delivering before reviewing **froze** the sprint, so the owed review could no longer be recorded against it (Sprint Freeze). The convenience cost a lifecycle capability.

### Patterns Discovered
- **Increment preview** — for a change to an existing page, preview the **new section as a wireframe** (not a throwaway scaffold); PRODUCE edits the real file. Cheap and honest.
- **Behaviour-already-exists branch of ATDD** — when the acceptance test passes immediately, produce the task as *test-after* and keep the test as a regression net (the rule the sprint-5 skill wrote; first real use here).

### Best Practices Confirmed
- **One authoritative state write** at the end, on the integration branch, resolved the per-branch divergence cleanly.
- **`-X theirs` merges + a state overwrite** — the code merged without conflict; only `.gse/` needed reconciling.

### Learning Notes Generated
- None (pedagogy axis disabled by user choice).

### Technical Debt (flagged)
- The **state-on-`main` drift** (DEC-025) is now the **top project friction**: it caused both findings above. It needs the structural fix (the coach proposed `git.strategy` matching practice + an active hook).
- Carried: TASK-021 (sprint-3 MEDIUMs); sprint-4/5 LOW sets; deploy (TASK-025) + README/demo script (TASK-009) still in the pool.

## Axe 2: Methodology Capitalization

**Coach invocation (`/gse:compound Axe 2 feed`):** the cross-sprint analysis is drawn from the `/gse:deliver`-close observations and the sprint ledger. Observations gathered: **4** (2 MEDIUM, 2 LOW). Themes: **2**.

### Theme 1 — `state-on-main drift` (MEDIUM, systemic)
- **Effective:** the drift is named (DEC-025), and each occurrence was caught (the integration branch was fast-forwarded; the `.gse/` state was reconciled).
- **Friction:** it struck **twice more** this sprint — (a) a feature branch cut from a **lagging integration branch** carried stale sprint-5 state; (b) **`.gse/` diverged per feature branch** (budget 1/2/3). Both cost time and could have silently corrupted a delivery.
- **Improvement proposal:** close it structurally — set `git.strategy` to match practice and install an active `protect_main` hook (confirm via `/gse:audit --auto`, T30). *A deviation re-recorded every sprint is a config that no longer matches practice.*

### Theme 2 — `review-gate bypass` (MEDIUM)
- **Effective:** the Override was **recorded** (DEC-028) with the user's reason, and the release notes carry the caveat — the guardrail did its job (it stopped and asked rather than silently shipping).
- **Friction:** the sprint shipped with **no independent verification**, and the deferral **then became a skip** — the review can no longer be recorded against the frozen sprint. The project's calibration data lost a sprint's findings density.
- **Improvement proposal:** keep the guardrail but add a **"deliver-unreviewed" health penalty** and require the review to be run (or explicitly waived *permanently*) **before** the freeze — so the choice can't silently convert a deferral into a loss.

### Calibration falsifiability review
- **P16 pushback thresholds (3/5/8): still never fired** (6 sprints) — the counters remain unwritten; unvalidated constants.
- **Findings density: not measured this sprint** (no review) — the 6-sprint series has a hole by design.

### Methodology section (routing)
- Observations: **4** · Themes: **2** · Route: *see the closure Gate below*.
- **Workflow ledger:** **no sprint-6 raw observations** — the coach sub-agent was **not invoked at sprint 6's activity closes** (collect→deliver). This is a **fidelity gap**: the orchestrator's Step-5 obligation (invoke the coach after each activity) was skipped while pushing the sprint through. The sprint's methodology signal was captured only at this COMPOUND (below), from the artefacts, not from live coach observations. Recorded for the audit trail (`/gse:audit` checks coach silence).

## Axe 3: Competency Capitalization

**Coach invocation (`/gse:compound Axe 3 feed`):** `pedagogy` is **disabled** by user choice; no proactive LEARN proposal.
- **Skills demonstrated:** the user made several consequential, explicit choices (the button style, the sprint composition, the unreviewed delivery) — deliberate, not rubber-stamped.
- **Competency map:** unchanged (no `/gse:learn` session). Next target (user's call): the pool's deploy (TASK-025) and README/demo script (TASK-009).

## Integration (Axe 1 / Axe 2 / Axe 3)

_Run at `/gse:integrate` (sprint-6 close)._

### Axe 1 — Project solutions routed
- **Patterns** (increment preview; the behaviour-already-exists ATDD branch): recorded here as conventions. **No config key added** (no enforcement surface; an inert key would violate the lightness rule).
- **Technical debt:** no new **project** debt. The state-on-`main` drift is a **methodology** item (Axe 2) — see `methodology-feedback.md`.

### Axe 2 — Methodology solutions routed
- **No GitHub ticket proposals to process — Axe 2 handoff file absent** (`export-only` chosen at COMPOUND). The two themes (state-on-main drift; review-gate bypass) are preserved in `docs/sprints/sprint-06/methodology-feedback.md` for manual submission.

### Axe 3 — Competency solutions routed
- **No learning notes** (`pedagogy` axis disabled); **competency map** unchanged (no `/gse:learn` session); **no accepted LEARN proposals** to persist.

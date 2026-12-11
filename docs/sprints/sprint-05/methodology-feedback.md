---
gse:
  type: methodology-feedback
  sprint: 5
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [PLN-005]
    decided_by: [DEC-025]
---

# Methodology Feedback — Sprint 5

## Summary
Sprint 5 (settle-up) was the first sprint to counter the project's recurring self-certification failure class **at design time** (and to have it independently proven), yet the same class reappeared one level up — an untrue Gate-tier contract and a "proven" claim resting on prose. Three themes are routed locally: a **falsification-artefact rule**, a **git-model mismatch** (branch-only + `protect_main` with no hook, now recorded in two sprints), and a **metric-design / sprint-boundary** note. The P16 counter thresholds remain empirically unvalidated (5 sprints, never fired).

## Theme 1 — A "falsification artefact" rule for contracts and "proven" claims *(MEDIUM, high value)*
- **Observation.** The review's HIGH (RVW-1610) was a **Gate-tier contract false of the code**: DEC-024/DES-010/OQ-008 promised "the lexicographically smallest among **all** minimum solutions"; `exactSettle` returns the lex-min only among the zero-sum partitions it enumerates, settled greedily (counterexample `1:-600, 2:-400, 3:+500, 4:+500`). MEDIUM RVW-1621: the "falsifiability PROVEN" claim lived in **review prose**; the ATDD red (`20ce43a`) was structural ("Cannot find module"). This is the same class as RVW-801/941/1401/TST-047 — a certification about the agent's own evidence — moved up one level.
- **Source refs.** review.md RVW-1610, RVW-1621; decisions.md DEC-024; commit 8a40e6d.
- **Evidence it is already being fought.** REQ-003 AC4 is the RVW-211 counterexample as an acceptance criterion that **fails under greedy**; TST-053 implements it; the test-strategist and the devil's advocate each **executed a greedy mirror** (emits 4) — a first; FIX committed it as a reproducible canary (`tests/settle-up-falsifiability.test.ts`).
- **Proposed improvement.** A first-class review check: *any Gate-tier contract or any "proven" claim must be backed by a committed, reproducible falsification artefact — and a contract's wording must be scoped to what the algorithm actually guarantees.* Track the **class**, not the count.

## Theme 2 — The configured git model does not match practice *(MEDIUM)*
- **Observation.** Branch-only PRODUCE (instead of `git.strategy: worktree`) is now recorded in **two** sprints — DEC-020 (S3) and DEC-025 (S5). DEC-025 additionally records that sprint-5 planning artefacts were committed **directly on `main`** because `protect_main: true` had **no active git hook**; the integration branch sat **11 commits behind** `main` and this was discovered only at TASK-006's git setup. Root: the live-server / main-checkout workflow does not fit the worktree + main-protected defaults, and the guardrail exists only as configuration.
- **Source refs.** decisions.md DEC-020, DEC-025; `.gse/config.yaml` (`git.strategy: worktree`, `protect_main: true`), `.git/hooks/` (only `*.sample`).
- **Proposed improvement.** Make branch-only **first-class** (set `git.strategy` to match practice), and close the guardrail gap structurally — confirm via `/gse:audit --auto` (T30) and install an active `protect_main` pre-commit hook. *A deviation re-recorded every sprint is a config that no longer matches practice.*

## Theme 3 — Metric design and sprint boundaries *(LOW)*
- **Observation.** Review/fix work books **0 complexity points**, so the velocity and findings-density trends understate real effort; the sprint-5 budget was honestly reconciled only at DELIVER (TASK-013's 2 pts registered then, not at PRODUCE). Separately, sprints **3/4/5 ran back-to-back with no `/gse:pause`** — no checkpoint exists for any of the three boundaries; per-sprint totals (3/4/2/2/3) sit well below the spec §8 feature-sprint guidance (12).
- **Source refs.** plan-summary.md (PLN-005 Outcome Metrics, budget reconciliation); status.yaml (activity_history); the sprint-5 promotion advise.
- **Proposed improvement.** Carry the metric-design note to a durable fix (record review/fix effort, or read the trend against the fixed 3-pt policy), and adopt `/gse:pause` at sprint boundaries (the checkpoint is the only machine-local recovery net).

## Calibration note
- **P16 pushback thresholds (3/5/8): never fired in 5 sprints** — the counters have never written. The constants are empirically **unvalidated** for this project; an unvalidated constant gives false assurance that pushback protection is active. (Candidate for the Theme-1 rule, or a threshold recalibration.)
- **Root-cause escalation (2/3/4): never fired** — plausible (defects were found before patching loops).

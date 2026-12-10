---
gse:
  type: methodology-feedback
  sprint: 1
  status: done
  created: "2026-12-10"
---

# Methodology Feedback — Sprint 1 (GSE-One v0.93.7)

## Summary

The lifecycle worked end-to-end in Full mode. Two recurring friction points concerned **coherence between an artefact's promise and what later artefacts actually deliver** — a greedy algorithm behind a "fewest" promise, and a declared test level that could not be run in the current environment.

## Theme — "promise ↔ delivery coherence"

**Observation A (source: RVW-211, DEC-006).** The project card promises settle-up "in the fewest payments"; REQ-003 specified a greedy heuristic (provably non-minimal) with no decision recording the downgrade. Caught only at REVIEW (devil-advocate).

**Observation B (source: DEC-007).** `test-strategy.md` declared an E2E level, but the environment had no Docker and the level's subject (the container) did not exist until a later sprint — the declared level was unrun at DELIVER, tripping Guardrail 2.

**Proposed improvement.** During DESIGN (or REQS), when a requirement's wording implies an optimality/quality claim, prompt explicitly: *"does the chosen algorithm/plan meet the claim, or should the claim be weakened?"* This would have caught RVW-211 before any code. Similarly, a declared test level could be flagged as *not-runnable-yet* when its subject depends on a future task.

## Sources

- `docs/sprints/sprint-01/review.md` — RVW-211
- `.gse/decisions.md` — DEC-006, DEC-007
- `docs/sprints/sprint-01/plan-summary.md` — Outcome Metrics

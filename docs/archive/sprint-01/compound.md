---
gse:
  type: compound
  sprint: 1
  status: done
  created: "2026-12-10"
---

# Compound — Sprint 1

## Axe 1: Project Capitalization

### What Went Well
- **atdd red→green** per task (failing acceptance test committed, then green) — a clean, auditable history.
- The **6-reviewer panel** found real issues (unbounded caps, N+1, missing error contract) that unit tests missed, before anything reached `main`.
- Budget held at 3/3; no scope creep.

### What Could Be Improved
- **Design ↔ code drift:** DES-003 said "validate at the `app.ts` boundary", the code split validation into a module (RVW-301/215). Reconcile the design *when the code changes shape*, not at review.
- **Promise vs algorithm:** the card says "fewest payments", REQ-003 specified a greedy heuristic (RVW-211). Align product promises and algorithms at DESIGN, not FIX.

### Patterns Discovered
- A **pure boundary helper** that takes the member-id set (no DB access) → testable validation.
- **Single-query LEFT JOIN + in-memory grouping** instead of N+1 list queries.

### Best Practices Confirmed
- Bounded row caps + security headers + a uniform error contract belong in the first code task, not a later hardening pass.

### Learning Notes Generated
- None yet (see Axe 3 proposal).

### Technical Debt
- Remove the starter `items` entity/route (RVW-231) with the ledger UI (TASK-008).
- Pin the base image by digest; wire `npm audit` into the build (RVW-234); campaign env metadata (RVW-236).

## Axe 2: Methodology Capitalization

- **Observations collected:** 3 (DEC-006, DEC-007, activity-history notes).
- **Themes:** 1 — *"product promise ↔ algorithm / level coherence"* (RVW-211, DEC-007).
- **Route chosen:** local export → `methodology-feedback.md` (no upstream repo configured for GSE-One).
- **Workflow ledger:** 7 raw observations (from the `/gse:go` coach run) condensed into 7 summary entries.

## Axe 3: Competency Capitalization

- **Learning goal:** "AI-assisted engineering" — exercised end-to-end: reqs → design → preview → tests → produce → review → fix → deliver.
- **Demonstrated:** atdd/TDD, review triage across severities, honest scope cutting to a 3-point budget.
- **Growth area:** keeping the design document in step with the code as tasks evolve.
- **Proactive LEARN proposal:** a short note on *"keeping design and code in sync (DES drift)"* — accept / decline / later.

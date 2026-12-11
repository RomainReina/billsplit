---
gse:
  type: compound
  sprint: 4
  branch: main
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-022]
    implements: [REQ-008]
    decided_by: [DES-009, DEC-021, DEC-022]
---

# Compound — Sprint 4

## Axe 1 — Project Capitalization

### What Went Well
- **The feature shipped clean, and the money rule is genuinely single.** `splitExpense()` **reuses `splitEqually()`** — the DA confirmed it is *not* a parallel re-implementation. The per-expense split and the balances cannot disagree by construction.
- **The figures were reproducible.** Unlike sprint 3 (RVW-1403, a figure frozen before the last change), every headline claim — 68/68, 14 files, typecheck clean, 63.2% — was verified on the current tree by the reviewers.
- **Regression was provably additive.** The impressionist scan confirmed 59 → 68 with nothing lost.
- **A design drift was finally killed.** The "three sections" divergence (RVW-1405/1425, carried since sprint 3) is reconciled by **DEC-022** — the sanctioned way (a superseding DEC, since DES-006 lives in the frozen sprint-3 file).

### What Could Be Improved
- **The top finding was again a self-certification defect.** For the **fourth** sprint running, the review's highest finding was a test that reports coverage it does not have: `TST-047` (the "one source of truth" guard) was a name-grep a real duplicate evades. The recurring class, not a one-off.
- **The contract lied once more.** `src/api.ts`'s `Expense` type required `shares`, but the POST response omitted it — a type that type-checks but is false (masked only because the page re-reads).
- **State-consistency slips at the close.** `plan.yaml` had TASK-022 `complexity: 1` vs `budget.total: 2`, and the workflow record initially omitted `review`/`fix` again (the coach's recurring record-completion defect).

### Patterns Discovered
- **A server-computed derived field, additively.** Adding `shares[]` to `GET /api/expenses` (rather than a second route) kept one request and one money rule — the shape for the coming **settle-up** (TASK-006) to reuse.
- **Name-and-shape contract tests.** The fix added `TST-049` (the POST shape *has no* `shares`) — pinning both halves of an asymmetric contract.

### Best Practices Confirmed
- **The independent review pays for itself.** Fourth sprint: it caught the class again (the HIGH) that the in-activity self-checks had passed.
- **A superseding DEC for a frozen decision** (DEC-022) — the clean way to amend a past decision without touching a frozen sprint.

### Learning Notes Generated
- None persisted (pedagogy axis disabled; no user-led evidence).

### Technical Debt (flagged)
- Carried: the dev-CSP defect (TASK-020); the sprint-3 MEDIUM set (TASK-021); the sprint-4 LOWs (RVW-1513..1524); `node:sqlite` experimental (TASK-019).
- New: **`src/api.ts` remains 0% covered** (mocked everywhere) — the type contract is enforced only by TypeScript (RVW-1502/1507 showed it can lie).

## Axe 2 — Methodology Capitalization

**Observations collected:** 5 raw → **4 themes**. Route: **local export only** (see the Gate).

| Theme | Severity | Observation |
|---|---|---|
| A non-falsifiable guard was the sprint's HIGH — 4th sprint running | HIGH | `TST-047`'s regex could not fail for its stated reason (RVW-1501); the same shape as RVW-801/941/1401. **The single strongest recurring signal in the project.** |
| The "0 HIGH" in-activity passes remain unverified until /gse:review | MEDIUM | Every sprint, the independent pass finds what the self-checks missed; the pattern is now stable across 4 sprints. |
| An asymmetric contract can be added without noticing | MEDIUM | GET gained `shares`, POST did not — a type that lies (RVW-1502). A shape test on both halves would have caught it at TESTS. |
| PREVIEW + Scope Reconciliation skipped → a declared NFR measurement dropped | LOW | REQ-103's "manual check at PREVIEW" was not performed for the changed page (RVW-1523); DEC-020 branch-only keeps skipping reconciliation. |

**Calibration falsifiability:** now **3** `plan-summary.md` archives carry `## Outcome Metrics` (sprints 2, 3, 4) — the **≥2 threshold is met**, so the review **can now run**. Confronted with the data: the **P16 pushback thresholds (3/5/8) have never fired** in 4 sprints because the counters have never written (sprint 2's invalidity notice) — a genuine calibration contradiction, recorded. `findings_per_point` 9.0 → 18.5 → **12.0** (the sprint-4 drop is the first non-degrading reading). `review_rounds`/`fix_rounds` = 1/1 each sprint (stable).

**Route chosen:** local export only → `docs/sprints/sprint-04/methodology-feedback.md`.

**Workflow ledger (Step 2.7):** sprint-4's raw observations condensed into per-axis summaries appended in `status.yaml → workflow_observations[]`.

## Axe 3 — Competency Capitalization

- **Skills demonstrated:** another crisp scope decision (sprint 4 = TASK-022 alone; sprint 5 = settle-up), an informed estimate move (1 → 2 pts on the coach's advise), and an **independent verification posture** — the user kept the review in the loop and chose to fix the HIGH **and all MEDIUMs**.
- **Concepts encountered:** the difference between a *falsifiable* guard and a *token-check* (TST-047 vs a real control); asymmetric API contracts (GET vs POST shapes); p95 of a small sample.
- **Competency map:** no change persisted (pedagogy disabled).
- **LEARN proposal (low-pressure):** *"A test that cannot fail — why a guard that greps for names proves nothing, and what a real control looks like."* Offered in the canonical P14 5-option format; nothing persisted until answered.

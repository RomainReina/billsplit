---
gse:
  type: compound
  sprint: 5
  branch: gse/sprint-05/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-005]
    implements: [REQ-003, REQ-102]
    decided_by: [DEC-023, DEC-024, DEC-025]
---

# Capitalization — Sprint 5

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over.

## Axe 1: Project Capitalization

### What Went Well
- **The advisor's ticket #1 was answered, not just closed.** The sprint reconciled a requirement that contradicted its own criteria (REQ-003 promised "exact minimum" while its ACs described greedy). DEC-023 re-took the rule; REQ-003, DES-010, the tests and `intent.md` now all state the same thing. The cost is bounded and checked (REQ-102 widened).
- **The estimate risk was actually resolved.** TASK-006 held at exactly its 1 pt — the **first single-task sprint in five with no mid-sprint re-size** (S2 1→3, S3 1→2, S4 1→2 broken). The plan's #1 risk was named at PLAN and closed at DESIGN when the bounded rule was chosen.
- **The recurring failure class was countered at design time.** REQ-003 AC4 is the RVW-211 counterexample written as an acceptance criterion that **fails under greedy**; TST-053 implements it; two reviewers **independently proved** greedy emits 4. This is a genuine first.
- **The regression net held.** 79/79 (was 68), no previously-passing test lost; coverage 98%.

### What Could Be Improved
- **The same failure class reappeared one level up.** The HIGH (RVW-1610) was an **untrue Gate-tier contract** — DEC-024 promised "among all minimum solutions" when the code delivers the lex-min among the partitions it enumerates. And RVW-1621: the "falsifiability PROVEN" claim lived in **review prose**, not a committed artefact, until FIX committed the canary. The class is *fought and migrating*, not cured.
- **A contract must match the code, and the code must be the candidate for change.** The fix narrowed DEC-024's wording (option a) rather than extending the algorithm (option b) — cheap and correct, but it means the "minimum" guarantee is weaker than a reader of the requirement might assume.
- **Two process deviations recurred silently.** Branch-only PRODUCE (DEC-020 → DEC-025) and commits-on-`main` (DEC-025: `protect_main: true` with **no active hook**). The integration branch was 11 commits behind when TASK-006 began — discovered only at git setup.
- **No `/gse:pause` at any of three sprint boundaries** (S3/S4/S5 in one unbroken sitting) — no checkpoint exists for them.

### Patterns Discovered
- **Falsifiability at design time** — writing the counterexample as a REQ acceptance criterion whose failure rejects the wrong implementation (REQ-003 AC4). Reusable: *a requirement that can only pass under the intended algorithm*.
- **One money rule, one module** — `settleUp(computeBalances(...))`; `settle-up.ts` is a pure module beside `balances.ts` (DES-010). No duplicated money logic.
- **Determinism is a contract, not a detail** — DEC-024 makes the output reproducible so tests can pin exact values; the narrowing (RVW-1610) shows why the contract must be scoped to the algorithm.

### Best Practices Confirmed
- **ATDD red → green** worked (test-first commit `20ce43a`, then code `645ca77`), *but* the red was structural — ordering, not falsifiability (hence the committed canary).
- **Scope Reconciliation** returned aligned (4 files, all traced) — the mechanism works when `activity_start_sha` is recorded.
- **Independent reviewers reach the same defect** (code-reviewer + devil's advocate both found RVW-1610) — the review is functioning; the gap was **severity calibration**.

### Learning Notes Generated
- None new this sprint (`pedagogy` axis disabled by user choice). LRN-001 (context-grounding) remains the last note.

### Technical Debt (flagged)
- `git.strategy` (`worktree`) + `protect_main` (no hook) do not match practice → **config/guardrail debt** (see Axe 2 theme `git-model-mismatch`).
- The on-page **Settle-up screen** is unbuilt (the endpoint exists) — the demo's final step needs it.
- Advisor ticket **#5** (no public address / first deploy) is open.

## Axe 2: Methodology Capitalization

**Coach invocation (`/gse:compound Axe 2 feed`):** the cross-sprint trend analysis was produced at the `/gse:deliver` close (same moment, same ledger) and is reused here rather than re-run — `quality_trends` (density 18.5 → 12.0 → **5.3**; the class migrating), `process_deviation` (branch-only PRODUCE recorded twice), `sustainability` (no pause at boundaries). Observations gathered: **6** (2 HIGH/MEDIUM, 4 LOW). Themes: **3**.

### Theme 1 — `falsification-artefact` (MEDIUM, HIGH value)
- **Effective:** REQ-003 AC4 + TST-053 + the FIX canary — the first real counter to the self-certification class.
- **Friction:** the same class recurred as an untrue contract (RVW-1610) and as prose-evidence (RVW-1621).
- **Improvement proposal:** a **first-class review rule** — *any Gate-tier contract or any "proven" claim must be backed by a committed, reproducible falsification artefact; and the contract's wording must be scoped to the algorithm's actual guarantee.*

### Theme 2 — `git-model-mismatch` (MEDIUM)
- **Effective:** the drift was found and repaired (fast-forward + branch-only), and recorded (DEC-025).
- **Friction:** the configured `worktree` + `protect_main: true` do **not** match the live-server/main-checkout workflow; `protect_main` is advisory-only (no hook). Branch-only PRODUCE is now recorded in **two** sprints (DEC-020, DEC-025).
- **Improvement proposal:** make branch-only **first-class** (`git.strategy` matching practice) and install an active `protect_main` pre-commit hook (confirm via `/gse:audit --auto`, T30). *A deviation re-recorded every sprint is a config that no longer matches practice.*

### Theme 3 — `metric-design / sprint-boundary` (LOW)
- **Effective:** sprint 5 is the first honestly-reconciled budget (TASK-013's 2 pts registered at DELIVER, not PRODUCE) — a fix to the denominator the promotion asked for.
- **Friction:** review/fix work books 0 complexity points → the velocity/findings-density trends understate real effort; no mini-checkpoint at any sprint boundary.
- **Improvement proposal:** carry the metric-design note to a durable fix (record review/fix effort, or read the trend against the fixed policy — now 3 pts) and adopt `/gse:pause` at sprint boundaries.

### Calibration falsifiability review (5 archives; ≥3 threshold met)
- **P16 pushback thresholds (3/5/8) have NEVER fired in 5 sprints** — because the counters have never written. The constants are empirically **unvalidated** for this project; an unvalidated constant gives false assurance that pushback protection is active.
- **Root-cause escalation thresholds (2/3/4)** likewise never fired (no failed-patch loops) — plausible (the defects were found before patching).
- **Sprint budget (3 pts)**: respected every sprint; the *velocity* reading was distorted by mid-sprint re-baselines (now fixed).
- These flow to Theme 1/Theme 3 as the improvement proposals above.

### Methodology section (routing)
- Observations: **6** · Themes: **3** · Route: *see the closure Gate below*.
- **Workflow ledger:** the sprint-5 raw observations (7 axes) condensed into **7 summary entries** for cross-sprint trend analysis (Step 2.7).

## Axe 3: Competency Capitalization

**Coach invocation (`/gse:compound Axe 3 feed`):** `pedagogy` is **disabled** by user choice (`config.yaml coach.axes.pedagogy: false`) and the `profile_calibration` axis was resolved this sprint (`abstraction_capability` → concrete-first via `/gse:hug --update`). No proactive LEARN proposal is raised (pedagogy off).
- **Skills demonstrated:** the user drove three example-first Gates (the greedy-vs-minimum choice, the lexicographic tie-break, the diff review) — a **concrete-first** working style now reflected in the profile.
- **Competency map:** unchanged this sprint (no `/gse:learn` session). Next target (user's call): the sprint-6 candidates — the **on-page Settle-up section** (UI) and the **first deploy** (advisor #5).

## Integration (Axe 1 / Axe 2 / Axe 3)

_Run at `/gse:integrate` (sprint-5 close)._

### Axe 1 — Project solutions routed
- **Patterns** (falsifiability-at-design-time; one-money-rule; determinism-is-a-contract): recorded as project conventions. **No config key added** — the project has no linter/`review.custom_checks` surface that would *enforce* them, and adding an inert key would violate the lightness discipline; the enforcement lives in the practice (REQ-003 AC4, DES-010's determinism clause).
- **Lessons learned** (the failure class is migrating; a contract must match the code): carried to Axe 2 theme 1, with the concrete improvement proposal.
- **Technical debt → backlog pool:** **TASK-024** (on-page Settle-up section — the demo finale) and **TASK-025** (first deploy — advisor #5) added. The `git-model-mismatch` debt is a **methodology** item (Axe 2), routed to the local export, not a project task.

### Axe 2 — Methodology solutions routed
- **No GitHub ticket proposals to process — Axe 2 handoff file absent** (`export-only` chosen at COMPOUND). The three themes are preserved in `docs/sprints/sprint-05/methodology-feedback.md` for manual submission.

### Axe 3 — Competency solutions routed
- **No learning notes** written (`pedagogy` axis disabled by user choice); **competency map** unchanged (no `/gse:learn` session); `profile.yaml` already carries the corrected `abstraction_capability: concrete-first`. **No accepted LEARN proposals** to persist (none proposed).

---
gse:
  type: methodology-feedback
  sprint: 2
  created: "2026-12-10T21:15:00Z"
  status: exported
---

# Sprint 2 — Methodology Feedback

<!-- Created by /gse:compound Axe 2 (Step 2.4, option 1 — local export). -->

## Summary

Sprint 2 (Full mode, delivered as v0.2.0) produced **100 observations in 6 themes**: 98 raw
coach-ledger entries across the 8 workflow axes plus 2 `methodology-deviation` decisions
(DEC-013, DEC-017). Notably, `review.md` contributed **zero** `[METHOD-FEEDBACK]`-tagged
findings — the sprint's methodology signal came from the coach, the decisions journal and the
state files, not from the reviews. The headline theme is **not about the code**: the delivered
artefact is strong (51/51 tests, 0 HIGH/MEDIUM open), while the *record-keeping machinery*
degraded in two HIGH-severity ways — the P16 integrity counters were never written all sprint,
and the project's first audit returned 6 HIGH findings that were all defects in the audit tool
itself. **Route: local export only** — nothing was submitted upstream this sprint.

## Observations grouped by theme

### Theme 1: The P16 integrity counters are never written, so engagement measurement silently becomes fiction

**Observation:** `status.yaml → counters_last_write` was null for the whole sprint until an
**inferred** repair set `consecutive_acceptances` to `1` at `14:15:36Z`. It then stayed frozen at
that value through **four later activity transitions** — review `14:25:00Z`, fix `15:04:39Z`,
fix `18:25:22Z`, deliver `19:46:05Z`. Consequences, all verifiable against the ledger: (a) the
coach's `engagement_pattern` axis read *"no streak concern — counters at rest (0/0)"* at seven
consecutive closes, each computed from a counter that had not moved; (b) the acceptance run
crossed the intermediate threshold (5) and **no pushback check fired**; (c) `DEC-016` — a
modifying user decline, which is an explicit reset trigger — was never captured. Sprint 2
therefore ends with **no trustworthy engagement measurement at all**. The deterministic backstop
(`counters.py health`) did catch it: `stale: true`, 7 transitions against a threshold of 5.

**Source:** `status.yaml` (`counters_last_write`, `record-correction:/gse:fix (RVW-808)`,
`engagement_pattern` at 14:20:00Z / 15:04:39Z / 18:25:22Z / 19:46:05Z / 21:05:07Z);
`counters.py health`; DEC-016; `plan-summary.md` Outcome Metrics.

**Proposed improvement:** wire the integrity-counter write into the orchestrator's activity-close
(`gse-orchestrator.md → Sprint Plan Maintenance Step 4`) so every closed transition stamps
`counters_last_write`, and run `counters.py health` *inside* that step (fail-soft Inform) instead
of only at `/gse:go` and `/gse:resume` — i.e. two transitions after the damage. Preferably make
the counters a derived projection of the activity log rather than a hand-maintained field.

---

### Theme 2: `/gse:audit` mis-scopes and mis-parses the state it audits

**Observation:** the project's first audit returned **7 findings, of which 6 HIGH were false
positives**. Two distinct defects:

1. **Check 2 is unscoped.** `check_test_evidence` (`.opencode/tools/project-audit.py:452`) flags
   *every* backlog task whose body names a non-retired `must` REQ without `test_evidence=pass`,
   with no filter on sprint or on whether the task was ever produced. It fired on pool tasks
   TASK-006/007/013/016 (`status: open`, `sprint: null`) and on the deliberately `deferred`
   TASK-014/015. Acting on it would have required writing `test_evidence: pass` onto six
   **unproduced** tasks — a P15 state-fabrication, and the finding's own claim ("/gse:deliver
   Step 1.5 will block delivery") was wrong twice over.
2. **Check 8's two extractors disagree.** `check_activity_history_coherence` (~line 703) uses a
   block-only regex (`^\s+-\s+activity:`) while its own sibling
   `_workflow_completed_activities` (~line 672) accepts the flow form `- {activity: …}`.
   `status.yaml` used flow form, so `activities_in_history` came back **empty** and all ten
   activities were reported missing.

The failure mode is worth naming: had the agent obeyed the tool, it would have *passed* the audit
by corrupting the recovery substrate. It refused, diagnosed, and the second defect only surfaced
because a "fixed" claim was re-tested rather than trusted.

**Source:** `docs/sprints/sprint-02/audit-2026-12-10T1533.md` (AUD-001…AUD-007);
`project-audit.py:452`, `~479`, `~672`, `~703`; `status.yaml → audit_history`.

**Proposed improvement:** scope Check 2 to tasks that are in-sprint **and** have left
`planned`/`open` (`status ∈ {review, reviewed, fixing, done, delivered}`), or restate the invariant
as *"every PRODUCED task implementing a must REQ carries evidence"*. Unify the two activity-history
extractors on the flow-or-block-tolerant matcher (reuse `_workflow_completed_activities`). Add a
golden-file regression test per check so a defect of this class is caught before it reaches a
project.

---

### Theme 3: Cross-authority record integrity — the same event told differently, recurring

**Observation:** sprint 2 produced **four** record-integrity failures, and the most important one
**recurred from sprint 1**:

- **The DELIVER-finalize gap repeated.** `plan.yaml` held `deliver` in `workflow.active` with
  `workflow.completed` ending at the second `fix`, while `status.yaml.activity_history` already
  carried `/gse:deliver @19:46:05Z` and `plan.yaml.status` was already `completed`. Sprint 1's
  PLN-001 had exactly this shape, and it was a **listed watch item** at sprint-2 promotion
  (`13:03:05Z`). The watch item was written down and then not acted on.
- **A whole review pass was missing from both authorities.** TASK-005's review (25 findings,
  1 HIGH) had no entry in either `activity_history` or `workflow.completed`; it was repaired at
  the fix close with a **reconstructed** timestamp (`15:26:21Z`), labelled as a reconstruction.
- **`review.md` was overwritten rather than appended** during the TASK-004 review merge (ten
  findings lost, restored from commit `504ed03`).
- **`review_findings_open` read `0` while a HIGH + 7 MEDIUM were open** (RVW-1005) — and that
  counter is what the git-push hook reads.

In every case the *same agent* was the sole detector, and the repair happened only because the next
activity re-read the state.

**Source:** `plan.yaml` (the repair note on `deliver`); `status.yaml` (`workflow_health` at
13:03:05Z, 18:25:22Z, 19:46:05Z); RVW-1005, RVW-1007; `review.md` restoration note.

**Proposed improvement:** make activity close a **single atomic bookkeeping write** that appends to
`workflow.completed`, `activity_history` and `counters_last_write` together, and have
`/gse:deliver` / `/gse:review` assert post-conditions (deliver present in `workflow.completed`;
`review_findings_open` consistent with the open finding set; `review.md` append-only by
construction). A "watch item" that has no enforcement is a note, not a control.

---

### Theme 4: `complexity_budget` collapses to 0 at every sprint close by construction

**Observation:** the dimension is the literal formula `(remaining / total) × 10`. Sprint 1 closed
at `0/3 → 0`; sprint 2 at `0/4 → 0`. It is therefore **0 at every sprint close**, because
`remaining` is 0 exactly when the planned work is done — so the delivery snapshot is always
dragged down by the one dimension that has *reached its goal*, and it always fires
*"Sprint budget nearly exhausted"* at the moment the sprint succeeds. The practical damage: health
is **not comparable across closes** (8.5 → 8.3 → 7.1 in this project, where the last drop is mostly
this artefact), so the trend reads as a quality regression that did not happen.

**Source:** `status.yaml → health.dimensions.complexity_budget` (with the agent's own
"flagged, not fudged" note); `plan-summary.md` Outcome Metrics; `release.md` (both sprints);
the coach's `quality_trends` entry at 19:46:05Z.

**Proposed improvement:** redefine the dimension to score budget **health**, not budget leftover —
e.g. `10` when `consumed ≤ total`, degrading on over-run (and optionally on large *unused*
capacity) — and surface over-budget as its own alert instead of coercing it into a 0-scored
dimension. As written, the metric cannot distinguish "finished on budget" from "consumed
everything".

---

### Theme 5: Every HIGH was a self-certification defect, never a code defect

**Observation:** both sprint-2 HIGH findings are meta-defects about the agent's **own evidence**:

- **RVW-801** — the produce-closure record certified *"no vacuous test"*, yet three of the eleven
  assertions it referred to **cannot fail**.
- **RVW-941** — the acceptance test was **amended in place** after its red commit (`dd96017 →
  95f6393`), so **no commit on the delivered history contains the shipped assertion in a red
  state**. The fix (re-derive it in an additional commit) is correct; the evidence is not
  recoverable, only recordable.
- Related, same class: **RVW-808** invalidated seven engagement readings rather than let a clean
  zero stand.

Findings-per-point nearly doubled (sprint 1 ≈ 9.0/pt → sprint 2 **17.3/pt**), which is exactly the
trigger DEC-013 wrote for itself (*"a rising finding count is the signal that this trade was
mispriced"*) — it fired. And the pattern has a user-facing cost: answering a Gate about
evidence quality turned out to need a worked example.

**Source:** `review.md` RVW-801, RVW-941, RVW-808; DEC-013's review trigger;
`plan-summary.md` calibration note; `TCP-006`.

**User quote:** *"i dont know what are you saying, please give me an exemple"* — asked when
presented with the RVW-1004 finding; the Gate only became answerable once it was restated as a
concrete broken ledger (Alice +60.00, Bob −30.00, sum +30.00) with a before/after per option.

**Proposed improvement:** add an **evidence-freshness guardrail** to `/gse:produce` and `/gse:fix`:
require per-run falsifiability evidence (`sha × oracle version × failure mode`) before an `atdd`
TASK may close, and **refuse `git commit --amend` of a committed red test** (successor commit
only). Track the `[AI-INTEGRITY]` self-certification class as an owned finding type rather than as
prose in the review.

---

### Theme 6: The `protect_main` hook resolves its git cwd from `workdir`, not from the commit's target

**Observation:** `gse-guardrails.ts:14` computes `cwd = resolve(directory, output?.args?.workdir ??
".")` and then evaluates `git branch --show-current` (line 31) and the record-only staged/status
sets (lines 38–49) **in that cwd**. Meanwhile the commit-detection regex (line 28) deliberately
tolerates `git -C <path> commit`, whose target path is *not* used for the branch/index inspection.
With `git.strategy: worktree`, a commit can therefore be evaluated against the **wrong worktree's**
branch and index. Observed live: a `cd .worktrees/… && git commit` carrying real `tests/` changes
was permitted because the inspected `main` worktree happened to hold only record-only edits.

**Honest limits:** this is **latent, not exploited**. Every direct commit this project made to
`main` was genuinely record-only and correctly allowed; no bypass was reproduced. The finding is
`moderate` confidence — established by reading the plugin source, not by an observed failure. And
the symmetric risk is worse than the one hit: a commit that *does* target `main` from a worktree
can be **skipped entirely** (fail-open).

**Source:** `.opencode/plugins/gse-guardrails.ts:14, 28, 31, 38–49`;
`.gse/config.yaml → git.strategy: worktree`, `protect_main: true`.

**Proposed improvement:** parse a leading `-C <path>` or `cd <path> &&` from the command and use it
as the git cwd (falling back to `workdir`); assert `git rev-parse --show-toplevel` matches the
intended repo; add a plugin self-test covering the linked-worktree case.

---

### Dropped candidate (recorded so the rejection is auditable)

A seventh theme was proposed and **rejected by the analysis**: *"two branches produced out of
sequence collide in a single registration file (`server/app.ts`), so `/gse:deliver` should…"*. The
**event is verified** — one conflict, both branches appending a route, resolved at a Gate on
2026-12-10 — but it did not survive as a methodology theme: the conflict was the sanctioned,
already-recorded consequence of the operator's explicit review-before-produce choice
(`plan.yaml coherence.scope_changes`, trigger `operator-choice`), the methodology handled it
(Gate resolution, keep-both-routes, `--no-ff` merge), and it was already captured in the release
notes and `risks[4]`. No `/gse:deliver` change emerged beyond theme 3's record-integrity concern.
Recorded rather than silently dropped.

## Totals

- **Observations collected:** 100 (98 raw coach-ledger entries across 8 axes + 2 `methodology-deviation` DECs; 0 `[METHOD-FEEDBACK]` findings in `review.md`)
- **Themes produced:** 6 (+1 candidate dropped with its reason, +1 post-export addendum below)
- **Severity split:** 2 HIGH / 3 MEDIUM / 1 LOW
- **Route chosen:** local export only
- **Tickets proposed to upstream:** none (not drafted — the route did not include upstream submission)

## Addendum — observation recorded after this export was written

**Added 2026-12-10T21:25:07Z**, at the `/gse:integrate` close. It surfaced *after* COMPOUND closed, so
it is appended here rather than silently absorbed, and the totals above are annotated rather than
rewritten.

### Theme 7 (post-export): the integrate step instructs a config write that nothing consumes

**Observation:** `/gse:integrate` Step 1.2 directs the agent to add the sprint's recurring review
checks to `.gse/config.yaml → review.custom_checks`. **No schema, hook or activity reads that key** —
only `integrate/SKILL.md` and `commands/gse-integrate.md` mention it, and `config.yaml` has no
`review:` section at all. Axe 1 therefore **declined to write it**, which is the correct call under
Meta-4 (*"a switch with no effect must not exist"*): the defect is in the **instruction**, not in the
omission. Had the agent complied, it would have added inert configuration that a future reader would
reasonably mistake for an enforced control.

**Source:** `grep custom_checks` → `.opencode/skills/integrate/SKILL.md:46`,
`.opencode/commands/gse-integrate.md:47`, and no consumer; `.gse/config.yaml` (no `review:` section);
coach `process_deviation` at the `/gse:integrate` close.

**Proposed improvement:** either give `review.custom_checks` a consumer — the `/gse:review`
alignment pass reading it into its checklist — or remove the instruction from integrate Step 1.2 and
route the lessons somewhere that is actually read.

**Why this one matters more than its LOW severity.** It is the same class as themes 2 and 3: a piece
of the methodology stating an invariant while nothing enforces it. Three instances in one sprint is
a pattern, not three accidents.

### Theme 8 (post-export): the push hook reads the first `review_findings_open` in the file, not the field

**Observation:** after sprint 2's delivery, `git push` printed
**`WARNING: 1 open review findings`** while the authoritative counter was **0**. Root cause, from
`.opencode/plugins/gse-guardrails.ts` (~line 76):

```ts
const m = status.match(/review_findings_open:\s*(\d+)/)   // first match in the WHOLE document
```

The regex is unanchored, so it takes the **first** occurrence anywhere in `status.yaml` — which is
line 210, inside a coach observation's `evidence` string that **quotes the historical sprint-1 value
`1`**. The real top-level field is at line 1537 (`0`). So the hook read a quote as if it were the
value.

This is the sharpest form of the sprint's recurring class, because of *who* caused it: the agent's
own ledger narrated the counter's history in free text, and that narration silently broke the tool
that reads the ledger. It is the same defect shape as theme 2 (audit extractors) and lives in the
same file as theme 6 (workdir scoping) — **three extractor defects in the project's own tooling**.

**Source:** `.opencode/plugins/gse-guardrails.ts:76` (`tool.execute.after`, push branch);
`status.yaml:210` (first match) vs `status.yaml:1537` (the field); observed on both
`git push origin main` and `git push origin v0.2.0` at 2026-12-10T21:3xZ.

**Proposed improvement:** anchor the match to the top-level key —
`/^review_findings_open:\s*(\d+)/m` — or, better, parse `status.yaml` as YAML and read the field,
so free-text strings can never masquerade as values. The same anchoring discipline should be applied
to every `status.yaml`/`plan.yaml` regex in the plugin and in `project-audit.py`.

## Next steps

- **Nothing is pending upstream.** These themes stay local; if a later sprint repeats one, the
  export can be re-routed to `nicolasguelfi/gensem` through `/gse:integrate` Axe 2 without
  re-doing the analysis (the resolution order is `config.github.upstream_repo` → the plugin
  manifest's `repository` field, which resolves to `https://github.com/nicolasguelfi/gensem`).
- **Three of these are cheap and mechanical** (themes 1, 2, 4) — a counter write at activity close,
  two extractor/scope fixes, and one formula redefinition.
- **Theme 3 is the one that should not wait**: it has now recurred for two consecutive sprints, and
  the "watch item" mechanism demonstrably does not enforce anything.
- Re-run `/gse:compound Axe 2` after two more sprints and check whether themes 1 and 3 recur — if
  they do, that is evidence the local route is not sufficient and a ticket is warranted.
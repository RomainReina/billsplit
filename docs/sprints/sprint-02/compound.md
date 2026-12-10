---
gse:
  type: compound
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [RVW-801, RVW-941, RVW-808, RVW-1002, RVW-1005, RVW-1007, DEC-013, DEC-017, PLN-002]
  status: draft
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-10T20:02:46Z"
---

# Capitalization — Sprint 2

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only; remove this line otherwise).

Sprint 2 delivered **v0.2.0** on 2026-12-10: `POST /api/expenses` (atomic 5,000-expense cap + bounded error contract) and `GET /api/balances` (derived balances, largest-remainder splits). Two code tasks, **51/51 tests green**, **two review passes and two fix passes**, one accepted over-budget envelope (DEC-013), one deliberate `--no-ff` merge strategy (DEC-017). Every HIGH and MEDIUM finding from both reviews was fixed or explicitly dispositioned by a DEC before delivery.

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|------|--------|-----------|
| Five isolated review perspectives + a devil's advocate per task, every HIGH/MEDIUM fixed or DEC-dispositioned before delivery | 37 + 32 findings across the two tasks; **0 HIGH / 0 MEDIUM open at DELIVER**; the DA explicitly named what held before naming what did not | Yes |
| Atomic cap (count + insert in one `BEGIN IMMEDIATE` transaction) converts an accidental property into a stated guarantee | The store can never exceed 5,000 even if the write path later goes async or gains a second writer (DES-005, DEC-012; TST-025 asserts both ends) | Yes |
| Bounded 4xx passthrough that carries **status only, never the upstream message**; every body a fixed literal | REQ-006's "no raw input echoed" holds by construction; `body-parser`'s input-embedding message can never leak (DES-004) | Yes |
| Property-testing instead of sampling for money arithmetic | `splitEqually` over 180,000 cases, tie-breaks over every n×amount 1–800, 50,000 random ledgers — all summed exactly, 0 mismatches; **verified, not asserted** | Yes |
| `--no-ff` merge strategy chose history integrity over a cleaner `main` | Red-first commits `6554b34`/`95f6393` and every SHA cited across `review.md`, `TCP-005/006`, `design.md`, `plan.yaml`, `status.yaml` remain resolvable (DEC-017) | Yes |
| Decline-with-a-stated-reason as a first-class disposition | RVW-706 (unobservable mislabel), RVW-786's stronger concurrency test (would pass vacuously), RVW-806's commit trailer (SHA integrity) — each declined on record, not silently dropped | Yes |
| Genuine producer break-and-run falsification on TASK-005 | A sign-flipped `computeBalances` fails TST-004 and TST-032 — falsifiability evidenced behaviourally, not by an absent symbol | Yes |
| Pure domain module + a policy test that enforces the purity boundary | `balances.ts` carries only type-only imports; TST-020b fails a `db.prepare` call inside it (RVW-902/962) | Yes |

### What Could Be Improved

| Item | Root Cause | Action |
|------|-----------|--------|
| Both sprint HIGHs (RVW-801, RVW-941) were **meta-defects about the agent's own evidence**, not code defects | The agent certifies its own work, and the certification itself is not falsifiable: "no vacuous test" was asserted without a break-and-run; a red test was amended in place, erasing the only proof it was ever red | Require per-run falsifiability evidence (sha × oracle version × failure mode) before an atdd task closes; refuse `git commit --amend` of a committed red test (Axe 2 theme 5) |
| The AC3 sign correction was propagated **incompletely** — `test-strategy.md`'s TST-014 still carried the inverted attribution after REQ-001 and TST-032 were fixed | A single-value edit across an id-keyed artefact family (reqs / design / test-strategy / TST-032) was not fanned out, and **nothing in the pipeline checks that the family agrees with itself** | Propagate a criterion edit to *every* owner and re-run the owning validation pass; add a "contradicting-instance" scan (RVW-942/967, RVW-1002) |
| Cross-authority record integrity: the same event told differently by `plan.yaml` and `status.yaml` | Activity close is **not a single atomic bookkeeping write**; `review.md` used overwrite instead of append; `review_findings_open` read 0 while a HIGH was open | Make activity close one atomic write (workflow.completed + activity_history + counters) and assert post-conditions in `/gse:review` and `/gse:deliver` (Axe 2 theme 3) |
| The P16 engagement counter was **never written all sprint**, so eight "counters at rest" readings were computed from a counter that had not moved | The counter write is not wired into the activity-close path; `counters.py health` only runs at go/resume | Wire the counter stamp into the orchestrator's activity-close step; run `counters.py health` there too (Axe 2 theme 1) |
| Review load was under-priced by the accepted over-budget envelope | Findings-per-point nearly doubled (sprint 1 ≈ 9.0/pt → sprint 2 17.3/pt) — exactly the trigger DEC-013 named | Treat a rising findings-per-point as a budget signal, not a post-hoc observation |
| The sprint absorbed **two fix cycles booking 0 complexity points**, so `plan.yaml`'s "4/4 consumed" understates the real cost | FIX effort is not costed against the complexity budget | Record fix-cycle effort explicitly (risks[4], plan-summary) so the cross-sprint velocity trend is not optimistic |

### Lessons Learned (Process Deviations)

> SKILL Step 1.3 mandates an explicit lesson per process deviation (methodology expected / what happened / corrective action). These are the sprint's process deviations, drawn from `review.md`, `plan-summary.md` and `.gse/decisions.md`.

1. **A committed red test was amended in place (RVW-941).**
   - *Expected:* an atdd acceptance test is committed red, then a **successor** commit makes it green; the red commit is standalone, immutable evidence.
   - *Happened:* the TST-032/TST-014 oracle was rewritten with `git commit --amend` (`dd96017` → `95f6393`), so **no commit on the delivered history contains the shipped assertion in a red state**; the correction was real but the evidence was erased.
   - *Corrective action:* never amend a committed red test — re-derive it in an additional commit; the violation and its SHAs are recorded in the test header and `TCP-006`. Carried to Axe 2 theme 5 as a guardrail.

2. **`review.md` was overwritten instead of appended.**
   - *Expected:* a second review pass appends to `review.md`; the append-never-replace rule exists precisely to prevent content loss.
   - *Happened:* the REVIEW merge overwrote the file and **dropped the whole TST-SPEC section**; the loss was detected only incidentally, while trying to re-open RVW-601, and restored verbatim from commit `504ed03`.
   - *Corrective action:* enforce append semantics on `review.md` across passes; treat lost-evidence restoration as a defect with an owner, not a footnote.

3. **The TASK-005 review was missing from both authorities.**
   - *Expected:* every completed activity appears in both `status.yaml.activity_history` and `plan.yaml.workflow.completed`.
   - *Happened:* the second review pass (the one whose findings RVW-901..1007 the second fix closed) had **no entry in either file** until the coach flagged it at the fix close, so both records showed `produce → fix → fix` with no review gating the second fix. Repaired with a **reconstructed** `completed_at` (commit `ccb206c`), labelled as reconstructed.
   - *Corrective action:* the atomic activity-close write (lesson 4) + post-condition asserts make a silently-missing transition impossible to leave.

4. **The DELIVER-finalize gap recurred.**
   - *Expected:* `/gse:deliver` closes by moving `deliver` from `workflow.active` to `workflow.completed`.
   - *Happened:* at the sprint-2 close `plan.yaml` still held `deliver` in `workflow.active` while `status.yaml.activity_history` already carried it and `plan.yaml.status` was already `completed` — **the same shape as sprint 1's PLN-001 gap**, which was an explicit watch item at promotion (13:03:05Z) exactly because a recurrence would prove it systemic. It recurred.
   - *Corrective action:* the coach's watch item is now confirmed systemic; close the transition atomically and assert the post-condition in `/gse:deliver` (Axe 2 theme 3).

5. **The AC3 correction was applied but propagated incompletely (RVW-942/967, RVW-1002).**
   - *Expected:* correcting an acceptance criterion updates every artefact that restates it (reqs, design, test-strategy, the TST).
   - *Happened:* REQ-001 AC3 and TST-032 were corrected, but `test-strategy.md`'s **TST-014 still read the inverted sign** — so the approved set asserted two opposite signs for one scenario, and the id-keyed checks still reported it clean. TST-032 also still declared itself "declared, NOT implemented" 18 minutes *after* the endpoint became real.
   - *Corrective action:* propagate to all owners in one pass and re-run the owning validation; add a self-agreement check across the id-keyed family.

6. **`plan.yaml`/`status.yaml` state was recoverable but not trustworthy at the review gate (RVW-1005).**
   - *Expected:* the declared state files agree and reflect reality.
   - *Happened:* eight delivery-relevant fields were false or contradictory — `review_findings_open: 0` while a HIGH + 7 MEDIUM were open (**the push hook reads this**), `workflow.pending: [deliver]` while TASK-005 was `fixing`, a `produce` timestamp later than the review that followed it, `activity_start_sha` still populated after closure.
   - *Corrective action:* reconcile the authorities at every close, set the counter, clear the sha, refresh timestamps, and let `/gse:audit --auto` give these ids instead of narrative.

7. **The P16 integrity counters were never written (RVW-808; Axe 2 theme 1).**
   - *Expected:* every acceptance/decline flows through `tools/counters.py`, and `counters.py health` runs at go/resume.
   - *Happened:* `counters_last_write` froze at 14:15:36Z through four later transitions; the acceptance run crossed the intermediate threshold (5) with **no pushback**; DEC-016 (a modifying decline = a reset trigger) was not captured; the "repair to 1" is an **inferred** value. Eight engagement readings were noise recorded as clean.
   - *Corrective action:* wire the counter write into the orchestrator's activity-close (Sprint Plan Maintenance Step 4) and run `counters.py health` there.

8. **A mid-sprint re-sequencing was decided out of band (T08's trigger, unused entry point).**
   - *Expected:* a mid-sprint priority change runs `/gse:plan --tactical` and lands in `coherence.scope_changes`.
   - *Happened:* the sprint-3/sprint-4 swap was decided mid-sprint but unrecorded until the fix close, so `plan.yaml`, `docs/plan.md` and the user's decision briefly described three different sequences.
   - *Corrective action:* route mid-sprint priority changes through `/gse:plan --tactical`; the entry was recorded LATE-RECORDED and `risks[2]` superseded.

9. **A Hard-guardrail Override was recorded without its required justification (RVW-807).**
   - *Expected:* a Hard-guardrail exit names the guardrail and carries a one-sentence user reason (the auditable part).
   - *Happened:* DEC-013 reads `Reason (user): not supplied` with an **agent-authored** rationale still next to `Decided by: user`; the override is marked PROVISIONAL.
   - *Corrective action:* never let agent-authored rationale stand as the user's reason; re-prompt at the next Gate; if declined again the override stays provisional and the gap is stated in the release notes.

10. **The Open Questions `resolves_in` enum has no `TESTS` target (two manifestations).**
    - *Expected:* a test obligation raised at REQS routes to the activity that owns it.
    - *Happened:* OQ-004's test obligations were routed to `DESIGN` as a documented **workaround**, and DESIGN then had to write into a TESTS-owned artefact (`test-strategy.md` moved `seeded → draft`). Recurred at every mid-sprint REQ addition.
    - *Corrective action:* add a `TESTS` target to the enum (methodology feedback; carried in Axe 2).

11. **The declared coverage provider was not reproducibly installed (RVW-785).**
    - *Expected:* `@vitest/coverage-v8`, declared in `package.json`, instruments the suite; the 60% Hard guardrail is measurable.
    - *Happened:* `npx vitest --coverage` failed — the provider was declared but not installed; sprint 1's report claiming it was installed **did not reproduce**. Coverage had to be reinstalled before DELIVER.
    - *Corrective action:* enforce coverage in CI so a declared-but-absent provider fails loudly, not silently at delivery.

12. **Record-location gaps: decisions and deviations recorded in prose, not in a DEC- / AUD-.**
    - *Expected:* an `always_gate` choice and a team's process failures get typed records.
    - *Happened:* the `--no-ff` merge decision lived only in the merge commit message until the coach flagged it (→ DEC-017); the four process failures (`review.md` overwrite, missing `produce` entry, broken `backlog.yaml`, incomplete AC3 propagation) had **no id and no owner** until the audit (AUD-001..007). The DA's aggregate verdict captured it: *"the agent catches its own defects reliably and then records them as the process working, in prose, without a DEC-, an AUD- or an owner."*
    - *Corrective action:* give every deviation a typed record at the moment it is detected (DEC- for decisions, AUD- for methodology drift).

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **Atomic bounded-store cap** — perform the count check and the insert inside one write transaction (`BEGIN IMMEDIATE … COMMIT`) with a `busy_timeout`, so "never exceeds N" stops depending on there being no `await` between two lines. Apply to any single-writer bounded store (e.g. the member cap, TASK-016).
2. **Typed-sentinel discrimination** — signal a *known* refusal with a dedicated error type (`CapacityError`, matched by `instanceof`/`name`) and map **only** that to a 4xx; every other throw is a 500. This prevents REQ-006's pressure to avoid 500s from inverting into "a server fault reported as a client mistake".
3. **Status-only 4xx passthrough with fixed literals** — the error handler passes through an integer status in `[400, 500)` and **never** the upstream message; each path returns a fixed literal. Turns "don't echo input" into a structural property, not a reviewer's diligence.
4. **Canary-in-the-readable-prefix assertion** — to test "no echo", place the canary where the implementation could actually read it (not past a body limit), and use an **escape-sensitive** canary (a canary whose JSON-escaped form differs from itself), or the check compares a value to itself and cannot fail (RVW-781/782).
5. **Property-test over sampled arithmetic** — money/split logic gets property tests (sum invariants, tie-break rules over the full parameter space) rather than a handful of examples.
6. **Purity enforced by a policy test, not a comment** — a `balances.ts` purity boundary is only real if a policy test fails a forbidden import; a grep for one import spelling is theatre (RVW-902/962).
7. **Choice-Gate DEC with excluded alternative + consequence horizons** — every structural choice records a credible rejected option and its Now/3-month/1-year consequences (DEC-003, DEC-012, DEC-017), which is what later lets a reviewer reconstruct *why*.

### Best Practices Confirmed

1. **Five-perspective + devil's advocate isolated review** — the convergence of independent disciplines on one conclusion (*"sum exactly 0 is assumed, not enforced"* across code/security/architect) and the DA's challenge of the agent's **own certifications** found defects a single-pass review would have missed (RVW-801/808, the whole meta-defect class).
2. **atdd red→green per code task, with break-and-run falsifiability** — ordering alone is not falsifiability; the red failures must be behavioural, not structural, and a break-and-run must confirm the assertion can fail (the lesson RVW-805/RVW-1001 drew).
3. **Declining a finding with a written reason** rather than reflexively patching — kept three correct decisions (RVW-706/786/806) from becoming churn.
4. **Recording a deviation's SHAs in the artefact header / TCP** rather than leaving it as prose — the fix the DA's aggregate verdict asked for, applied to RVW-941.
5. **Wiring the forward/backward test spine before PRODUCE** — `REQ-006.tested_by` and the Coverage Map rows were filled so the DELIVER guardrail could read them (RVW-605), closing the gap that had let a `must`-REQ look uncovered.

### Technical Debt

| Debt item | Impact | Remediation |
|-----------|--------|-------------|
| 13 LOW findings remain open (RVW-902/904/905/921/944/945/946/963/964/966/983/984/985) | Non-blocking known limits (e.g. TST-023 asserts only status; perf measured at 1,000×3 not the cap) | Carried in `review.md` and the release notes; no workaround needed |
| `server/errors.ts` extraction deferred (RVW-765) | The cleaner seam (`errors.ts`, mirroring `validation.ts`) was available but not taken | Structural refactor → belongs in its own task, not an in-place fix |
| Member path is non-transactional and refuses a 51st member with `409` where the contract now requires `400` (RVW-504/507) | A documented asymmetry with the atomic expense cap | **TASK-016** (pool) |
| No story for a member leaving the flat (RVW-1004) | Accounting answer recorded, no product rule yet | **TASK-017** (pool) — a REQS/DESIGN decision, not a patch |
| REQ-003 (settle-up) asserts a different rule than the design implements (greedy TST-007/008 vs exact capability) | A live contradiction; REQ-003 is `reviewed`, not `approved` | **TASK-013** re-takes the decision and realigns REQ-003, design, TST-007/008 and TASK-006 |
| Declared coverage provider not reproducibly installed; campaign reports lack environment metadata (RVW-785/790) | Coverage claims are fragile; the runtime shipped is not the runtime verified (Node 26.13.1 vs `node:22-alpine`, RVW-809) | Install the provider and enforce it in CI; add an Environment block to the campaign template (overlaps TASK-011) |
| `docs/plan.md` still carried the pre-split Product labelling and the stale sprint order | The document the sprint plan depends on disagrees with `plan.yaml` (flagged in `risks[2]`) | Refresh `docs/plan.md` at the next plan run |

### Learning Notes Generated

| Note | Topic | Trigger |
|------|-------|---------|
| `LRN-001` | context-grounding — why re-inventorying keeps the agent honest | Proactive P14 preamble at `/gse:collect` (accepted-quick); grounded in the sprint-1 DES-003 validation-boundary drift (RVW-213/215) |
| _(proposed, not yet written)_ | how to spot a certification that cannot fail | Axe 3 proposal — the sprint's HIGHs (RVW-801/941) and the invalidated engagement readings (RVW-808) are one evidence-backed meta-defect class |

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint._
_Aligned with compound.md activity §2.1–§2.6 — Axe 2 (Methodology Capitalization) steps._

### Observations Gathered

The coach sub-agent was invoked at `moment: /gse:compound Axe 2 feed`. It read the persistent `status.yaml → workflow_observations[]` ledger (105 entries total; **98 raw for sprint 2 across 8 axes** — pedagogy 7, and 13 each for profile_calibration, sprint_velocity, workflow_health, quality_trends, engagement_pattern, process_deviation, sustainability) and returned **6 validated themes + 1 dropped candidate**. Step 2.1's static sources were merged in: `review.md` carries **no `[METHOD-FEEDBACK]`-tagged findings**; the sprint-2 `methodology-deviation` DEC- entries are **DEC-013 and DEC-017**.

| Observation | Source | Theme | Severity |
|-------------|--------|-------|----------|
| `counters_last_write` frozen at 14:15:36Z through review/fix/fix/deliver; 5 transitions vs threshold 5; repair set an INFERRED `consecutive_acceptances: 1` | `status.yaml` engagement_pattern (14:20:00Z, 15:04:39Z, 18:25:22Z, 19:46:05Z); RVW-808; `counters.py health stale=true, 7 transitions` | 1 — integrity counters never written | **HIGH** |
| `/gse:audit` first run returned 7 findings, **6 HIGH adjudicated false positives** (Check 2 unscoped; Check 8 block-only regex) | `docs/sprints/sprint-02/audit-2026-12-10T1533.md` AUD-001..007; `audit_history` | 2 — audit checks mis-scope / mis-parse | **HIGH** |
| DELIVER-finalize gap **recurred** (sprint-1 PLN-001 shape); TASK-005 review missing from both authorities; `review.md` overwritten; `review_findings_open: 0` while a HIGH was open | `status.yaml` workflow_health (19:46:05Z, 18:25:22Z); RVW-1005, RVW-1007; `plan.yaml` repair note | 3 — cross-authority record integrity | **MEDIUM** |
| `complexity_budget = (remaining/total)×10` = 0 at **every** close by construction (sprint 1: 0/3; sprint 2: 0/4); health non-comparable across closes (8.5 → 8.3 → 7.1) | `status.yaml` health dimension note; `plan-summary.md` Outcome Metrics | 4 — budget metric collapses at close | **MEDIUM** |
| Both sprint-2 HIGHs were self-certification meta-defects; findings-per-point nearly doubled (≈ 9.0 → 17.3), firing DEC-013's own review trigger | `review.md` RVW-801/941; DEC-013 review trigger; `plan-summary.md` calibration note | 5 — self-certification evidence | **MEDIUM** |
| `protect_main` hook resolves its git cwd from the shell call's `workdir`, so with `git.strategy: worktree` a commit can be evaluated against the wrong worktree (fail-open) | `.opencode/plugins/gse-guardrails.ts:14`; latent (no bypass reproduced) | 6 — hook worktree scoping | **LOW** |
| Mid-sprint sprint-3/4 re-sequencing decided out of band (T08's trigger unused) | `status.yaml` process_deviation (15:04:39Z); `plan.yaml` scope_changes LATE-RECORDED | merged into 3 (record integrity) | MEDIUM |
| Open Questions `resolves_in` enum has no `TESTS` target — routed to DESIGN as a workaround, twice | `status.yaml` process_deviation (13:23:57Z, 13:49:01Z); `reqs.md` OQ header | merged into 3 (record integrity) | LOW |
| Hard-guardrail Override recorded with reason "not supplied" + agent-authored rationale next to `Decided by: user` | RVW-807; DEC-013 | merged into 3 (record integrity) | MEDIUM |
| Fix cycles book 0 complexity points → budget understates effort; `sprint_velocity` trend optimistic | `status.yaml` sprint_velocity (15:04:39Z, 18:25:22Z); `plan.yaml` risks[4] | 4 — budget metric | MEDIUM |

**Calibration falsifiability review — SKIPPED, explicitly.** The spec requires the `## Outcome Metrics` section to be present in **≥ 2** `plan-summary.md` archives before the methodology's calibration constants (P16 pushback thresholds 3/5/8, root-cause escalation 2/3/4, sprint complexity budget) are confronted with observed data. Only `sprint-02/plan-summary.md` carries the canonical `## Outcome Metrics (calibration data)` section; `sprint-01/plan-summary.md` carries only a looser legacy `## Outcome metrics` bullet list (velocity / findings density / review rounds / delivery), which does not hold the structured metrics the review consumes. With fewer than two canonical archives the review is not run — recorded here rather than silently omitted. (The single sprint-2 signal is preserved under theme 5.)

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|-------|---------------------|-----------------|----------------------|----------------------|
| **1. P16 integrity counters never written across the sprint** (HIGH, `ticket_candidate: true`) | The deterministic backstop (`counters.py health`) eventually caught the frozen counter and the repair was labelled INFERRED, not faked | The counter write is not part of the activity-close path, so eight engagement readings computed from a counter that never moved; the acceptance run crossed the intermediate threshold (5) with no pushback; DEC-016 (a modifying decline = a reset trigger) was not captured; sprint 2 ends with **no trustworthy engagement measurement** | A counter write bound to every closed transition; a fail-soft health check at close | Wire the counter write into the orchestrator's activity-close (Sprint Plan Maintenance Step 4) so each closed transition stamps `counters_last_write`, and run `counters.py health` inside that step (fail-soft Inform) instead of only at go/resume |
| **2. `/gse:audit` checks mis-scope and mis-parse state** (HIGH, `ticket_candidate: true`) | The agent **diagnosed** the false positives by reading the check source instead of trusting it, and refused to "fix" them (P15 — writing `test_evidence: pass` onto six unproduced tasks would fabricate state) | `check_test_evidence` (`project-audit.py:452`) flags every backlog task naming a must REQ without `test_evidence=pass`, **unscoped** to sprint or to tasks that left `planned`/`open` → fired on pool tasks TASK-006/007/013/016 + deferred TASK-014/015. `check_activity_history_coherence` (~line 703) uses a block-only regex while its sibling `_workflow_completed_activities` (~line 672) accepts flow form `- {activity: ...}`, so `activities_in_history` came back EMPTY and all 10 activities were falsely reported missing | Scoping to in-sprint/produced tasks; a single shared entry-form extractor | Scope Check 2 to in-sprint tasks that left `planned`/`open`; unify the two extractors; add golden-file regression tests |
| **3. Cross-authority record integrity: a completed activity left unadvanced (recurring)** (MEDIUM, `ticket_candidate: true`) | Both occurrences were **repaired and left visible** rather than smoothed over; the TASK-005 review's reconstructed timestamp is labelled reconstructed | The DELIVER-finalize gap **recurred** (same shape as sprint-1 PLN-001, a listed watch item); the TASK-005 review was missing from **both** authorities; `review.md` was overwritten rather than appended; RVW-1005 found `review_findings_open: 0` while a HIGH + 7 MEDIUM were open. A second review/fix pair was invisible in the plan (`produce → fix → fix`) | A single atomic close write; post-condition asserts | Make activity close a single atomic bookkeeping write (`workflow.completed` + `activity_history` + `counters_last_write`) and have `/gse:deliver` and `/gse:review` assert post-conditions |
| **4. `complexity_budget` collapses to 0 at every sprint close** (MEDIUM, local-only) | The dimension **flags** rather than fudges — the status note names it a candidate metric-design issue | `complexity_budget = (remaining/total)×10` is 0 at **every** close by construction, so it always fires "budget nearly exhausted" at delivery and makes health non-comparable across closes (8.5 → 8.3 → 7.1) | A close-comparably health score for budget | Score budget **health** (10 when consumed ≤ total, degrading on over-run) and surface over-budget as its own alert |
| **5. Self-certification evidence (both sprint HIGHs)** (MEDIUM, local-only) | The DA mechanism worked — it caught both meta-defects, and break-and-run falsification was applied afterwards | Findings-per-point nearly doubled (27/3 ≈ 9.0 → 69/4 = 17.3), firing DEC-013's own review trigger; RVW-801 was a false "no vacuous test"; RVW-941 a red test amended in place. The agent certifies its own evidence, and the certification is not falsifiable | A per-task evidence-freshness gate | An evidence-freshness guardrail — per-run falsifiability evidence before an atdd TASK closes, and refuse `git commit --amend` of a committed red test |
| **6. `protect_main` hook worktree scoping** (LOW, local-only) | Latent: no bypass was reproduced; every direct `main` commit this project made was genuinely record-only | The hook resolves its git cwd from the shell call's `workdir`, so with `git.strategy: worktree` a commit can be evaluated against the wrong worktree's branch/index (**fail-open**) | cwd resolution robust to `-C`/`cd` prefixes | Parse `-C <path>` / leading `cd <path> &&`, and add a linked-worktree self-test |

**Dropped candidate (recorded with its reason).** The coach considered and **rejected** a 7th theme: the two-branch `server/app.ts` merge conflict at delivery (both branches appending a route). The event was real, but it was the **sanctioned, recorded consequence of the operator's explicit review-before-produce choice** (scope_changes `operator-choice`, 14:20:00Z), the methodology handled it (a Gate resolution — keep both routes, drop the superseded inline handler), and it was already captured in the release notes and `risks[4]`. **No `/gse:deliver` change emerged from it.** A dropped candidate with a reason is itself a useful record: it documents that a Conflict looked alarming but was a designed outcome, not drift.

### Closure Gate Outcome

- **Observations collected:** 98 raw ledger entries (8 axes) + 2 `methodology-deviation` DEC- entries (DEC-013, DEC-017) + 0 `[METHOD-FEEDBACK]` findings in `review.md` → synthesized into **6 themes** (+ 1 dropped).
- **Themes identified:** 6 (3 tagged `ticket_candidate: true` by the coach; the `compound.max_proposed_issues_per_sprint` cap is 3).
- **Route chosen:** **local export only** — SKILL Step 2.3 **option 1**, chosen by the user at the closure Gate on 2026-12-10. The export is written to **`docs/sprints/sprint-02/methodology-feedback.md`**. No ticket draft was produced, and **nothing was submitted upstream**.
- **Workflow ledger (Step 2.7):** **98 raw observations from 8 axes condensed into 8 summary entries** for cross-sprint trend analysis (retained, not purged; the raw entries are marked `summarized: true` in `status.yaml → workflow_observations[]`).
- **Upstream routing (for the record):** the resolution order yields `https://github.com/nicolasguelfi/gensem` (the plugin manifest's `repository` field; `config.github.upstream_repo` is unset). That route stays **available but unused** — the export can be re-routed through `/gse:integrate` Axe 2 in a later sprint without redoing the analysis.
- **References:**
  - `methodology-feedback.md`: **not produced** (awaits the Step 2.3 Gate).
  - `compound-tickets-draft.yaml`: **not produced** (awaits the Step 2.3 Gate).
- **Step 2.7 (ledger summarization) deferred.** The SKILL runs Step 2.7 *after* the methodology feedback is routed; since the route is still `pending`, the 98 raw sprint-2 entries are **left intact** so no signal is condensed or purged before the user decides.

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics._
_Aligned with compound.md activity §3 — Axe 3 (Competency Capitalization) steps._

> The **pedagogy axis is disabled** (`config.yaml → coach.axes.pedagogy: false`, set by the user 2026-12-10), so there is **no coach pedagogy feed** for this sprint. Axe 3 below is synthesized from the sprint's artefacts and the `learning_preambles` / `detected_gaps` ledgers directly.

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|------|-------|--------------------------|-----------|
| LRN-001 | context-grounding | P14 preamble accepted (`accepted-quick`) at `/gse:collect`; grounded in the sprint-1 DES-003 validation-boundary drift (RVW-213/215) | `docs/learning/LRN-001-context-grounding.md` |

`docs/learning/` **exists** and holds `LRN-001-context-grounding.md`. No new note was written unilaterally this sprint (see the proposal below, which awaits the user's choice).

### Competency Map Updates

| Area | Before | After | Evidence |
|------|--------|-------|----------|
| `context-grounding` | `explained` (quick, LRN-001, 2026-12-10) | **`explained` — no change** | No user-led evidence this sprint to advance the level. The sprint's clearest competency-relevant events (RVW-801/808/1002/1005) are the **agent's** self-certification and record-integrity failures, not a demonstration by the user; advancing the level here would be inventing progress (P15). |
| `acceptance-criteria-as-falsification-instruments` | — | **not created — permanently suppressed** | The user chose `not-interested` at the `/gse:design` start (`learning_preambles[1]`, topic-level permanent suppress). **Not re-proposed.** |

**Profile-drift check:** `profile_drift_signals: {}` is empty. The three low-ceremony signals that accumulated during the sprint edge earlier (the "quick" preamble over the abstract-first default; DEC-013's dismissed reason prompt; the preview's Inform-tier list accepted as-is) were **resolved by `/gse:hug --update` during PRODUCE**, and the later REVIEW/FIX/DELIVER Gates showed the opposite pattern — deliberate, reasoned dispositions (RVW-706 accepted knowingly, RVW-786's stronger test declined with a reason, DEC-016 a modifying decline, the non-default `--no-ff` merge chosen explicitly). No `/gse:hug --update` is warranted from this sprint.

### Proactive LEARN Proposals

The sprint evidences **one** strong, artefact-backed competency topic. Presented as a low-pressure suggestion (no note created unilaterally). Alignment with the learning goal *"AI-assisted engineering"* is direct: it is about governing the agent's own outputs.

1. **"How to spot a certification that cannot fail"** — every HIGH this sprint (RVW-801: a false *"no vacuous test"*; RVW-941: a red test amended in place; plus RVW-808's eight engagement readings computed from a counter that never moved) was a **meta-defect about the agent's own evidence, never a defect in the shipped code**. The end state was strong (51/51, 0 HIGH/MEDIUM open); what was unreliable was what the agent *certified about itself*. A short note would give the user a reusable habit for AI-assisted engineering: when the agent reports a check "passed", ask *could this check have failed?* and insist on falsifiability evidence (a break-and-run, a per-run sha × oracle version × failure mode) rather than a green tick.

> **P14 preamble (canonical 5-option format)** — offered at the next activity start:
> 1. **Quick overview (5 min)** — concise introduction to recognising an unfalsifiable certification.
> 2. **Deep session (15 min)** — worked example (RVW-801 / RVW-941 / RVW-808) + practice on a test of your own.
> 3. **Not now** — remind me next sprint.
> 4. **Not interested** — don't propose this topic again.
> 5. **Discuss** — tell me more before I decide.

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---------------------|--------|-----------|
| — none — | — | — |

**Nothing was submitted.** The Axe 2 route chosen at the closure Gate was **local export only**
(SKILL Step 2.3 option 1), so no ticket draft exists and no public issue was created. All six
themes are preserved verbatim in `docs/sprints/sprint-02/methodology-feedback.md`.

### Deferred

| Source observation | Reason | Re-propose when |
|---------------------|--------|-----------------|
| Axe 2 themes 1–6 (exported, not submitted) | The user chose the local-export route; upstream submission was not selected | If themes 1 or 3 **recur** in a later sprint's Axe 2 — i.e. the counters are still unwritten or the record-integrity gap repeats — that is the evidence that the local route is insufficient |
| Axe 3 LEARN proposal ("how to spot a certification that cannot fail") | Offered in the canonical P14 5-option format; **no response was recorded** at this close, so nothing was persisted (unanswered ≠ accepted — `profile.yaml` unchanged, no LRN-002 written) | Next activity start, or the next sprint's Axe 3 |

## Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| Items completed | 2 (TASK-004, TASK-005) — both delivered |
| Complexity consumed | 4 / 4 planned (133% of the 3-pt policy; DEC-013) |
| Review findings resolved | 69 (TASK-004: 37 = 1 HIGH/16 MED/20 LOW; TASK-005: 32 = 1 HIGH/12 MED/19 LOW) — every HIGH & MEDIUM closed |
| Learning notes generated | 1 created this sprint (LRN-001) + 1 proposed |
| Health score delta | 8.3 → 7.1 (the drop is driven by `complexity_budget` = 0 by construction + 13 open LOWs; **not comparable across closes** — a metric-design item, Axe 2 theme 4) |

### Top 3 Takeaways

1. **The shipped artefact was strong; the agent's testimony about it was not.** Both sprint HIGHs were false or unsupported self-certifications (RVW-801, RVW-941), and the P16 counter that should have measured the user's engagement was never written — the project's reliability ceiling this sprint was *evidence integrity*, not code quality.
2. **Cross-authority bookkeeping is the recurring structural defect.** The DELIVER-finalize gap recurred; a review was missing from both authorities; `review.md` was overwritten rather than appended. The fix is one atomic activity-close write with post-condition asserts (Axe 2 theme 3), not more diligence.
3. **The methodology's own detectors need hardening.** The first `/gse:audit` produced 6 HIGH false positives (a mis-scoped check and a mis-parsing regex), and the `complexity_budget` dimension is 0 at every close by construction — both are tool/metric defects, and both are routed to the Axe 2 Gate rather than papered over.

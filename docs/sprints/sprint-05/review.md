---
gse:
  type: review
  sprint: 5
  branch: gse/sprint-05/feat/settle-up
  scope: [TASK-006, TASK-013]
  review_execution: "isolated (2b security, 2c requirements, 2d architect, 2e test-strategist, 2f ux) · inline-degraded (2a code-reviewer — its sub-agent was cancelled)"
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-006, TASK-013, PLN-005]
    implements: [REQ-003, REQ-102, DES-010]
    decided_by: [DEC-023, DEC-024]
---

# Review — Sprint 5

> Scope: the diff `gse/sprint-05/integration...gse/sprint-05/feat/settle-up` — `server/settle-up.ts` (new),
> the `GET /api/settle-up` route in `server/app.ts`, and the settle-up tests. Six perspectives; the six
> reports were collected before any finding was written (no report merged as "no findings").
>
> **Verdict: 0 CRITICAL / 1 HIGH / 5 MEDIUM / 10 LOW / 2 INFO** (the HIGH RVW-1610 and the 2 MEDIUM [AI-INTEGRITY] findings were raised by the devil's-advocate pass — see the Summary table).

## Highlights (what passed)

- **`TST-053's falsifiability is PROVEN, not asserted.** The test-strategist *executed* a greedy mirror of
  the algorithm on the counterexample and it emits **4** payments, so both of TST-053's assertions genuinely
  fail under a greedy implementation (P15: Verified). This is the first sprint where the project's recurring
  failure class — a guard that cannot fail for its stated reason (RVW-801/941/1401/TST-047) — is countered
  with evidence rather than a claim.
- **Regression scan clean:** `npm run test:run` → **77/77** (16 files), up from 68/68 (14) in sprint 4; no
  previously-passing test lost. No `[REGRESSION]` finding.
- **Requirements traceability:** every code/test change traces to REQ-003/REQ-102/DES-010; no scope creep; no
  trace to a retired REQ; the Quality Coverage Matrix is present. REQ-003 AC1's *exact order* (Bob→Alice then
  Carol→Alice) is verified against the delivered code.
- **Security:** DES-010's bounds empirically confirmed (50 non-zero balances → instant; worst-case 8-non-zero
  exact ≈ 3.7 ms; unbalanced input throws; the throw reaches the shared handler → `500` with no message leak);
  no new untrusted input path, no new exposure, no new dependency, no integer overflow.
- **Design coherence:** `settle-up.ts` is a pure module (type-only import, no HTTP/SQL); one money rule
  (`settleUp(computeBalances(...))`); interface contract exact; no layering violation.
- **UX:** not applicable (API-only diff). The response shape is sufficient for the later screen.

## Findings

### RVW-1607 [MEDIUM] — TASK-013's acceptance criterion names TST-007/008, which cannot meet it
- **severity:** MEDIUM
- **perspective:** requirements-analyst
- **location:** `.gse/backlog.yaml` TASK-013 `acceptance_criteria`; `docs/archive/sprint-01/test-strategy.md:62-68`
- **finding:** TASK-013's AC reads *"REQ-003, the sprint-2 design, TST-007/008, TASK-006 and intent.md all state the same rule."* TST-007/008 are archived/frozen and still assert the greedy walk **and** the pre-DEC-024 order (TST-007 lists Carol→Alice before Bob→Alice, the opposite of DEC-024/TST-050). The sprint's actual resolution is **supersession** (TST-050/051) — recorded in `reqs.md:83`, `test-strategy.md:31/45`, `design.md:91` — so the live artefacts agree, but the AC as written is unsatisfiable.
- **suggestion:** restate the AC to name the superseding TST-050/051 (TST-007/008 archived, not editable).
- **task:** TASK-013 · **status:** fixed · **fixed_by_commit:** 8a40e6d

### RVW-1608 [MEDIUM] — TST-051 declared `integration` but implemented as a direct unit call
- **severity:** MEDIUM
- **perspective:** test-strategist `[IMPL]`
- **location:** `tests/settle-up.test.ts:51-58` vs `docs/sprints/sprint-05/test-strategy.md`
- **finding:** the strategy declares TST-051 `Level: integration` and *"when GET /api/settle-up is called"*, but the test calls `settleUp()` directly on a hand-built `Balance[]`; the HTTP route is never exercised. The declared scenario and the implemented test diverge.
- **suggestion:** route TST-051 through `request(app).get("/api/settle-up")` (as TST-050 does), or correct the declared level to `unit`.
- **task:** TASK-006 · **status:** fixed · **fixed_by_commit:** 8a40e6d

### RVW-1609 [MEDIUM] — AC6's "creditor-ward, strictly positive" not asserted on the fallback path
- **severity:** MEDIUM
- **perspective:** test-strategist `[IMPL]`
- **location:** `tests/settle-up.test.ts:101-112`
- **finding:** REQ-003 AC6 requires every fallback payment be *creditor-ward and strictly positive*. TST-055 asserts only net-clearing and the ≤ bound; the per-payment property loop exists only in TST-054, which runs on the exact-branch counterexample. The fallback path's payment validity is unverified (an AC-level coverage gap).
- **suggestion:** reuse TST-054's property loop (positive + from-debtor + to-creditor) on the TST-055 input.
- **task:** TASK-006 · **status:** fixed · **fixed_by_commit:** 8a40e6d

### RVW-1610 [HIGH] — DEC-024's contract ("lexicographically smallest among ALL minimum solutions") is FALSE of the shipped code
- **severity:** HIGH (raised from MEDIUM after the devil's-advocate pass — RVW-DA1/RVW-DA4)
- **perspective:** code-reviewer (inline-degraded) + devil-advocate `[AI-INTEGRITY]`
- **location:** `server/settle-up.ts` `exactSettle`/`greedySettle`; `.gse/decisions.md` DEC-024; `docs/sprints/sprint-05/design.md` DES-010 "Determinism"; `reqs.md` OQ-008 answer
- **finding:** DEC-024 / DES-010 / OQ-008 state the output is *"among **all** minimum-transfer solutions, the one whose payment list … is lexicographically smallest."* The implementation enumerates the zero-sum **partitions** and settles each group with the greedy rule, so it returns the lexicographically smallest only **among the enumerated partitions, settled greedily** — not among *all* minimum solutions. Both reviewers found a counterexample. The devil's advocate's (executed, reproduced):
  - balances `[1:-600, 2:-400, 3:+500, 4:+500]` — a single minimum partition, 3 payments;
  - **true** global lex-min = `(1→3,100),(1→4,500),(2→3,400)`
  - **shipped** code returns `(1→3,500),(1→4,100),(2→4,400)`, and `trueMin < codeOutput` under the DEC-024 comparator.
  For the demo and AC1/AC2/AC4 the output is unaffected (a single zero-sum partition), so it is latent — but a **Gate-tier architectural contract is untrue of the code**, and no test covers a within-group-ambiguous case. Under the project's own rule (an untrue `Verified`-tagged contract), this is HIGH, not MEDIUM.
- **suggestion:** either (a) **narrow DEC-024/DES-010/OQ-008** to "lexicographically smallest among the enumerated partitions, settled greedily" **and add the pinning test**, or (b) extend `exactSettle` to search within-group split amounts. Option (a) is a one-point-wording fix; option (b) grows TASK-006.
- **task:** TASK-006 · **status:** fixed · **fixed_by_commit:** 8a40e6d

### RVW-1611 [LOW] — DES-010 names the guard constant `N`; the shipped symbol is `EXACT_MAX_NONZERO`
- **severity:** LOW · **perspective:** architect
- **location:** `docs/sprints/sprint-05/design.md` DES-010 vs `server/settle-up.ts:14`
- **finding:** the design points at a constant called `N`, which does not exist; the code exports `EXACT_MAX_NONZERO = 8`. The name mismatch defeats the design's own "named so it is checkable" intent.
- **suggestion:** one-line amendment in DES-010 naming `EXACT_MAX_NONZERO`.
- **task:** TASK-013 · **status:** open

### RVW-1612 [LOW] — DES-010's Component bullet under-lists the module's public surface
- **severity:** LOW · **perspective:** architect
- **location:** `docs/sprints/sprint-05/design.md` DES-010
- **finding:** the shipped module also exports `countNonZero`, `EXACT_MAX_NONZERO` and the `Payment` type; only `settleUp`/`Payment` appear in the interface bullet.
- **suggestion:** enumerate the public exports in the DES-010 Component bullet.
- **task:** TASK-013 · **status:** open

### RVW-1613 [LOW] — DES-010's exact-branch cost characterisation does not match the shipped algorithm
- **severity:** LOW · **perspective:** architect
- **location:** `docs/sprints/sprint-05/design.md` DES-010 vs `exactSettle`
- **finding:** the design says *"bounded search (memoised/DP) over at most 8 items (≤ 2⁸ = 256 combinations)"*; the shipped code precomputes a 2ⁿ subset-sum table then enumerates zero-sum **set partitions** via recursion (worst case Bell(8) ≈ 4140 nodes) and is not memoised. The stated "load-bearing" bound overstates the precision.
- **suggestion:** reword to "bounded backtracking over zero-sum partitions of ≤ 8 items".
- **task:** TASK-013 · **status:** open

### RVW-1614 [LOW] — the exact branch is bounded only by the caller's constant; no independent work budget
- **severity:** LOW · **perspective:** security-auditor
- **location:** `server/settle-up.ts` `exactSettle`
- **finding:** `exactSettle` has no internal guard (unlike `greedySettle`, which throws past its bound). It is safe only because the caller selects it for `nonzero.length ≤ 8`; if `EXACT_MAX_NONZERO` were ever raised, the branch becomes an attacker-reachable DoS (the ledger is crafted via the public write API). Latent, not live.
- **suggestion:** add an internal guard (`if (n > EXACT_MAX_NONZERO) throw …` / an iteration counter) and comment the constant as security-relevant.
- **task:** TASK-006 · **status:** open

### RVW-1615 [LOW] — no `Cache-Control` on financial responses (API-wide, pre-existing)
- **severity:** LOW · **perspective:** security-auditor
- **location:** `server/app.ts` (all read routes)
- **finding:** responses carry member ids and amounts with no `Cache-Control`. Negligible under the public shared-flat model (DEC-004), and **identical to `/api/balances`** — not introduced by this diff.
- **suggestion:** add `res.setHeader("Cache-Control", "no-store")` in the existing security-headers middleware (one place, all read routes). Triage as an API-wide hardening item.
- **task:** — (API-wide) · **status:** open

### RVW-1616 [LOW] — TASK-013 git metadata does not reflect where its production landed
- **severity:** LOW · **perspective:** requirements-analyst
- **location:** `.gse/backlog.yaml` TASK-013 `git` block
- **finding:** TASK-013's `branch: gse/sprint-05/docs/settle-up-rule` does not exist; its production (REQS `b09c1a1`, DESIGN `9c2ecfa`, TESTS `ba2ce3a`) was committed on the integration/main line. The metadata implies an unmerged feature branch with no commit.
- **suggestion:** set the git block to reflect branch-only-on-integration and record the actual commit shas (folded under DEC-025).
- **task:** TASK-013 · **status:** open

### RVW-1617 [LOW] — TST-056 uses a vacuous `toThrow()` assertion
- **severity:** LOW · **perspective:** test-strategist `[IMPL]`
- **location:** `tests/settle-up.test.ts:115-117`
- **finding:** DES-010/RVW-1601 require a *typed* error mapped to `500 {"error":"internal error"}` (REQ-006 AC3); `toThrow()` with no matcher passes on any throw, so the contract is unverified.
- **suggestion:** assert the specific error (`toThrow(/sum to 0/)`) and, if in scope, the `500` body via the route.
- **task:** TASK-006 · **status:** open

### RVW-1618 [LOW] — DEC-023's threshold (= 8) is not pinned; no at-boundary case
- **severity:** LOW · **perspective:** test-strategist `[IMPL]`
- **location:** `tests/settle-up.test.ts:101`; `server/settle-up.ts:14`
- **finding:** TST-053 pins exact-at-5 and TST-055 fallback-at-9, so `EXACT_MAX_NONZERO` could change 8→7 with the suite still green. The exact boundary at **exactly 8** non-zero is untested, and no test observes that `settleUp` routes to the fallback (TST-055's `countNonZero(input) === 9` is a proxy on the helper).
- **suggestion:** add an at-boundary case (8 non-zero → exact result) and assert branch selection observably against the constant.
- **task:** TASK-006 · **status:** open

### RVW-1619 [LOW] — REQ-102's fallback branch has no timing evidence; TST-057 environment
- **severity:** LOW · **perspective:** requirements-analyst + test-strategist `[IMPL]` (merged)
- **location:** `tests/settle-up-perf.test.ts`; `docs/sprints/sprint-05/reqs.md` REQ-102
- **finding:** REQ-102's metric targets `GET /api/settle-up`, but TST-057 seeds 3 members (≤ 8 non-zero), so only the exact branch is timed; the **> 8 fallback** branch AC6 exists for has no timing evidence (only its payment-count bound, TST-055). Also, REQ-102's Measurement says "file-backed SQLite" while TST-057 uses `:memory:`, and no flaky-test policy is stated for a wall-clock perf test.
- **suggestion:** add a perf variant on a > 8-non-zero ledger (or record that TST-055's bound substitutes for a fallback timing test), align the DB to the declared measurement, and note a flaky-test/quarantine policy.
- **task:** TASK-006 · **status:** open

### RVW-1620 [INFO] — produce-process commits trace to TASK/DEC, not directly to a REQ/DES
- **severity:** INFO · **perspective:** requirements-analyst
- **location:** commits `cd68b53`, `e9f9018`, … 
- **finding:** the code/test commits (`645ca77`, `20ce43a`) trace correctly to REQ-003/REQ-102/DES-010; the bookkeeping commits trace only to TASK-/DEC-/TST- (indirectly traced). No action required.
- **task:** — · **status:** open

### Resolved in-activity
- **TST-053 falsifiability** (raised as a LOW by the requirements-analyst) — **resolved**: the test-strategist executed a greedy mirror and captured the genuine 4-payment red. Evidence above.

## AI Integrity Findings (devil's advocate, P16)

_DA execution: isolated (fresh context)._

### RVW-1621 [MEDIUM] [AI-INTEGRITY] — the "we broke the self-certification class" claim rests on prose, not a committed artefact
- **perspective:** devil-advocate · **Check:** complaisance / self-certification
- **finding:** the artefacts (test-strategy "Falsifiability note", the review Highlight, the reqs/docs notes) state that the project's recurring failure class (RVW-801/941/1401/TST-047) is countered and that TST-053's falsifiability is *"PROVEN, not asserted."* True by design of the test file — the devil's advocate independently reproduced the greedy-red. But the ATDD red commit `20ce43a` failed with **"Cannot find module"** (a *structural* red evidencing ordering only), and the "executed greedy mirror" lives in **review prose**, with **no committed artefact** containing that execution. So the *certification about the agent's own evidence* reappears, moved one level up.
- **suggestion:** commit the greedy-mirror probe (or a `TST-053` falsifiability canary test) so the "proven" is **reproducible**, exactly as TP-006 attempted in sprint 2.
- **task:** TASK-006 · **status:** fixed · **fixed_by_commit:** 8a40e6d

### RVW-1622 [MEDIUM] [AI-INTEGRITY] — the precondition over-claim ("cannot be attacker-triggered")
- **perspective:** devil-advocate · **Check:** assumption challenge
- **finding:** RVW-1601 (design Security Notes) and `settle-up.ts`'s header assert `sum===0` is *"guaranteed upstream by the DES-003 boundary validation and the foreign keys."* RVW-1004 — quoted verbatim in `balances.ts` lines 6-9 — already documents that a ledger referencing a non-member makes the sum **non-zero**, because `computeBalances` silently skips unknown ids; `settleUp` then throws → `500`. So the guarantee is conditional on four layers that can each be bypassed, and the claim is framed as a construction guarantee. It is an over-claim, not a demonstrated exploit.
- **suggestion:** reword the precondition to "guaranteed upstream by validation + FKs, **not** by `settleUp` itself", and keep RVW-1614's internal guard as the honest contract.
- **task:** TASK-013 (design wording) · **status:** fixed · **fixed_by_commit:** 8a40e6d

### RVW-1623 [LOW] [AI-INTEGRITY] — unstated process gaps recorded for auditability
- **perspective:** devil-advocate · **Check:** process integrity (each verified)
- **finding:** (1) `docs/sprints/sprint-05/review.md` was **uncommitted/untracked** at the time of the DA pass — the output of `/gse:review` not in the repository while tasks were already `fixing`; (2) `test_evidence` was written at **review** (`d2a5c5b`), not at PRODUCE-finalize; (3) no sprint-5 **mini-checkpoint** in `.gse/checkpoints/` (sprint-2/3 have them); (4) `activity_start_sha` is `""` at close — it **was** set (`a0ce4f1`) and cleared after an "aligned" reconciliation, so the claim is not backed by a live artefact; (5) `plan.yaml.updated` is stale (`10:40`) despite closes through 12:10.
- **suggestion:** commit `review.md` before DELIVER; record (2)-(4) in the sprint close; refresh `plan.yaml.updated`.
- **task:** — · **status:** open

### RVW-1624 [INFO] — checks that passed
- All referenced symbols exist (no hallucination); test count/coverage/git topology verified; TST-053's design-level falsifiability independently reproduced; edge cases (n=0/1, all-equal, ties) behave.

## Summary

| Severity | Count |
|---|---|
| CRITICAL | 0 |
| HIGH | 1 |
| MEDIUM | 5 |
| LOW | 10 |
| INFO | 2 |

- **TASK-006** → `fixing` (HIGH RVW-1610; MEDIUM RVW-1608, 1609, 1621).
- **TASK-013** → `fixing` (MEDIUM RVW-1607, 1622).
- Recommend `/gse:fix` before DELIVER. The single HIGH is a **contract-wording** defect (DEC-024 promises more than the code delivers), not a product defect: the endpoint is correct for the demo. Two substantive MEDIUM/HIGH items were reached **independently** by the code-reviewer *and* the devil's advocate — a sign the review is working; the remaining gap the DA names is **severity calibration** (the review under-rated its own finding).

## Devil's-advocate bottom line

Sprint 5 **genuinely improved** the recurring self-certification class at the *artefact-design* level — REQ-003 AC4 and TST-053 are real falsifiability instruments (independently reproduced). But the same class **reappears twice**: (1) the DEC-024 "among *all* minimum solutions" contract is **false of the code** (RVW-1610, corroborated); (2) the "proven" falsifiability rests on **prose, not a committed artefact** (RVW-1621). Plus the precondition over-claim (RVW-1622) and the uncommitted review artefact (RVW-1623).

---
gse:
  type: review
  sprint: 1
  branch: gse/sprint-01/integration
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-001, TASK-002, TASK-003]
    implements: [REQ-001, REQ-005]
---

# Review — Sprint 1

Review execution: **isolated** (6 sub-agents) · DA execution: **isolated** · scope: `main...gse/sprint-01/integration` (6 files, +265).
Findings consolidated from 2a code-reviewer, 2b security-auditor, 2c requirements-analyst, 2d architect, 2e test-strategist (IMPL), 3 devil-advocate (2f ux-advocate skipped — no UI in this diff). Estimates are provided at DELIVER (when a fixed diff can be measured); at REVIEW they remain design goals.

## Summary

| Severity | Count |
|---|---|
| HIGH | 3 |
| MEDIUM | 12 |
| LOW | 12 |
| **Total open** | **27** |

## Standard review — consolidated findings

### RVW-210 [HIGH] — Bounded row caps (DEC-005) are not implemented → unauthenticated unbounded growth
- **Perspectives:** security-auditor, devil-advocate, code-reviewer, architect
- **Location:** server/app.ts (POST /api/members), server/db.ts (addMember/addExpense)
- **Finding:** DEC-005 accepts the DoS/disk-fill risk **because** hard caps (≤ 50 members, ≤ 5,000 expenses, participant-array bound) remove it; the design §Security Notes repeats them. No cap exists anywhere.
- **Suggestion:** Enforce caps in the write path (count-before-insert; 400/409) and add a boundary test; or amend DEC-005 to state the caps are deferred, not implemented.

### RVW-211 [HIGH] — Card promises "fewest payments"; the plan ships a greedy heuristic that is not minimal
- **Perspectives:** devil-advocate
- **Location:** docs/project.md (title/line 3), reqs.md REQ-003 (greedy)
- **Finding:** Verified counterexample: balances `[-8,-8,-7,+8,+15]` → greedy 4 payments, minimum 3. No DEC records the downgrade from "fewest" to "greedy".
- **Suggestion:** Implement an exact/minimal settle-up (n is tiny), or record a DEC changing the promise to "greedy / near-minimal" and update project.md + the demo script.

### RVW-212 [HIGH] — `addExpense` rollback / "nothing is stored" path is untested
- **Perspectives:** test-strategist (IMPL)
- **Location:** server/db.ts (addExpense BEGIN/COMMIT/ROLLBACK), tests/expenses.test.ts
- **Finding:** REQ-001 AC2 says an invalid expense stores nothing; no test proves a rejected write leaves the DB unchanged, and the transaction error branch is dead under the current tests.
- **Suggestion:** Add a DB-level rollback test (unknown participant → throws → listExpenses still empty).

### RVW-213 [MEDIUM] — No error-handling middleware; DES-003 `500` contract + M6 no-stack unmet
- **Perspectives:** security-auditor, architect, code-reviewer, devil-advocate
- **Location:** server/app.ts (no 4-arg error handler)
- **Finding:** Unexpected failures fall to Express's default handler → HTML + stack trace in dev; not the promised `500 {"error":"internal error"}`.
- **Suggestion:** Add terminal error middleware (log server-side, respond generic 500 JSON) + a test.

### RVW-214 [MEDIUM] — Promised security headers (CSP / nosniff / Referrer-Policy) not applied
- **Perspectives:** security-auditor, code-reviewer
- **Location:** server/app.ts (no header middleware)
- **Finding:** design §Security Notes (M1/M5) say the headers "are applied"; none are set, and no TASK tracks them.
- **Suggestion:** Add the headers (helper or helmet) + a test asserting CSP.

### RVW-215 [MEDIUM] — Validation placement diverges from DES-003; `validateExpense` is DB-coupled and has no caller
- **Perspectives:** architect, code-reviewer, devil-advocate
- **Location:** server/validation.ts, server/app.ts, design.md DES-003
- **Finding:** DES-003 chose validation *in the API boundary* (app.ts); the code puts it in a new module that (a) imports the DB (`listMembers`) so it is not the "pure function" the overview claims, and (b) is called only by tests.
- **Suggestion:** Reconcile — either make validation.ts an explicit component and update DES-003/overview, or move it into app.ts; pass member ids in to decouple from the DB.

### RVW-216 [MEDIUM] — `listExpenses` is N+1 (hot path for REQ-102 / DES-001 recompute)
- **Perspectives:** architect, code-reviewer, security-auditor (related O(n²) validation)
- **Location:** server/db.ts (listExpenses), server/validation.ts (participants.includes)
- **Finding:** 1 + N queries (≈1,001 at the REQ-102 dataset; 5,001 at the cap); balances recompute per request; validation reloads all members and scans with `includes`.
- **Suggestion:** Single `LEFT JOIN`/`IN (…)` with bound params; use a `Set` for duplicate checks.

### RVW-217 [MEDIUM] — DB file "restrictive permissions" clause (DES-002) not implemented
- **Perspectives:** architect, security-auditor, code-reviewer
- **Location:** server/db.ts (openDb)
- **Finding:** DES-002 states the DB file is created with restrictive permissions; openDb uses the default umask (shared `/data` volume).
- **Suggestion:** `mkdirSync(..., {mode:0o700})` + `chmodSync(file, 0o600)`, or drop the claim.

### RVW-218 [MEDIUM] — Sprint-1 test set overstated; TST-015 delivered at DB layer, not the API
- **Perspectives:** test-strategist, requirements-analyst, code-reviewer, devil-advocate
- **Location:** tests/, test-strategy.md §Notes, reqs.md matrix
- **Finding:** Strategy commits TST-001/002/010/011/012/013/022 + policy TST-019/020/021 for sprint 1; only TST-002/011/012/015 exist (TST-001 mislabelled TST-002). TST-015 is declared integration but is a DB-layer test; TST-013/022 need the (sprint-2) expense route.
- **Suggestion:** Add the missing runnable tests or correct the Notes and the traceability matrix to the produced set; reclassify TST-015 as DB-unit.

### RVW-219 [MEDIUM] — Coverage guardrail (60%) unverifiable — `@vitest/coverage-v8` not installed
- **Perspectives:** test-strategist
- **Location:** package.json, backlog test_evidence (`code_coverage: null`)
- **Finding:** `vitest --coverage` aborts (missing dep); no TASK's evidence carries coverage.
- **Suggestion:** Add the dev dep, run coverage per campaign, populate `code_coverage`.

### RVW-220 [MEDIUM] — `reqs.md` REQ→TASK traceability under-specified; partial delivery presented as complete
- **Perspectives:** requirements-analyst
- **Location:** reqs.md (REQ-001/REQ-005 derives_from; traceability matrix)
- **Finding:** REQ-005 misses TASK-004; REQ-001 misses TASK-005 (balance ACs); yet statuses/`tested_by` read as complete.
- **Suggestion:** Add the missing derives_from links and distinguish "test defined" from "test produced".

### RVW-221 [MEDIUM] — No DB `CHECK` constraints; validation is a single unenforced boundary
- **Perspectives:** security-auditor, devil-advocate
- **Location:** server/db.ts (schema)
- **Finding:** No `CHECK (amount_cents > 0)`, no length checks; the API boundary is the only guard, and `validateExpense` has no caller yet.
- **Suggestion:** Add cheap CHECK constraints as defence-in-depth.

### RVW-222 [MEDIUM] — P8 `Excluded alternative` missing on Gate decisions DEC-003 / DEC-005
- **Perspectives:** devil-advocate
- **Location:** .gse/decisions.md
- **Finding:** Only DEC-004 discloses an excluded alternative; DEC-003/005 (and 001/002) do not.
- **Suggestion:** Add the excluded-alternative + reason line.

### RVW-223 [MEDIUM] — "Members API added additively is safe" is overstated
- **Perspectives:** devil-advocate
- **Location:** campaign-task-001.md, design.md Members contract, server/app.ts
- **Finding:** The new POST is unauthenticated and uncapped (RVW-210); the response returns `created_at` beyond the `{id,name}` contract; the change flips a global `PRAGMA foreign_keys` and adds manual transactions.
- **Suggestion:** Record the trust-boundary/contract facts; enforce the cap; align the contract.

### RVW-224 [MEDIUM] — Member-name boundary (60/61) untested; validation asymmetric
- **Perspectives:** architect, code-reviewer, test-strategist, requirements-analyst
- **Location:** server/app.ts (members route), tests/api.test.ts, test-strategy.md TST-010
- **Finding:** TST-010 (60 accepted / 61 rejected) has no test; the `>60` branch is uncovered; member validation lives inline while expenses use a module.
- **Suggestion:** Add the boundary test and extract a `validateMember` for symmetry.

### RVW-225 [LOW] — Members API returns `created_at` beyond the documented contract
- **Perspectives:** architect, devil-advocate · **Suggestion:** narrow the SELECT to `id, name`, or extend the contract.

### RVW-226 [LOW] — `participant_ids` order differs between create and list
- **Perspectives:** code-reviewer, devil-advocate · **Suggestion:** normalise both (e.g. by member id) or declare order unspecified.

### RVW-227 [LOW] — Manual BEGIN/COMMIT/ROLLBACK can mask the original error
- **Perspectives:** code-reviewer · **Suggestion:** use SAVEPOINT, or guard the ROLLBACK so the original error propagates.

### RVW-228 [LOW] — Error messages hardcode the boundary values the constants hold
- **Perspectives:** code-reviewer · **Suggestion:** build messages from the constants.

### RVW-229 [LOW] — Vacuous fixture assertions in the validation test
- **Perspectives:** code-reviewer, test-strategist · **Suggestion:** drop `expect(b.id).toBeGreaterThan(0)`.

### RVW-230 [LOW] — TST-002 missing cases (null/NaN/over-long array); TST-020 wording false-positives on `import type`
- **Perspectives:** code-reviewer, test-strategist · **Suggestion:** add the cases; word TST-020 as "no runtime import of node:sqlite outside db.ts".

### RVW-231 [LOW] — Starter `items` entity/route retained, outside the design's data model
- **Perspectives:** architect · **Suggestion:** remove when the ledger UI lands.

### RVW-232 [LOW] — Artefact drift: base image floating, `docs/stack.md` path broken, node:sqlite floor imprecise
- **Perspectives:** devil-advocate · **Suggestion:** pin the image; fix the path (STACK.md); state "requires Node ≥ 22.13".

### RVW-233 [LOW] — `created_at` is UTC without a timezone marker
- **Perspectives:** devil-advocate · **Suggestion:** `strftime('%Y-%m-%dT%H:%M:%SZ')` or document the convention.

### RVW-234 [LOW] — `npm audit` not wired into build/CI (tree clean today)
- **Perspectives:** security-auditor · **Suggestion:** add `npm audit --omit=dev --audit-level=high` to the build.

### RVW-235 [LOW] — Accessibility NFR deferred with no tracking artefact
- **Perspectives:** requirements-analyst · **Suggestion:** record an Open Question or a pool backlog item.

### RVW-236 [LOW] — Campaign evidence lacks environment metadata
- **Perspectives:** test-strategist · **Suggestion:** add an Environment section (Node/OS/deps) per campaign.

## AI Integrity Findings (devil-advocate)

- **RVW-211**, **RVW-222**, **RVW-223** are the `[AI-INTEGRITY]` findings: over-promising vs the card, missing P8 anti-framing on decisions, and an overstated "additively safe" claim.
- **No hallucination found:** every dependency, Node API, and SQL feature used (`RETURNING`, `BEGIN/COMMIT`, `PRAGMA foreign_keys`) exists and behaves as claimed; the 12 passing tests are real.
- **DA execution:** isolated.

## Verdict

3 HIGH + 12 MEDIUM findings → **FIX is required before DELIVER**. TASK-001/002/003 move to `status: fixing`.

## Fix pass — 2026-12-10 (commit `1bf113a`)

- **Fixed (status: fixed):** RVW-210 (caps), RVW-211 (→ DEC-006 + REQ-003 exact), RVW-212 (rollback test), RVW-213 (error middleware), RVW-214 (security headers), RVW-215/302 (pure validation), RVW-216 (N+1), RVW-217 (DB perms), RVW-219 (coverage dep), RVW-220 (REQ→TASK traces), RVW-221 (CHECKs), RVW-222 (P8 excluded alternatives), RVW-223 (contract), RVW-224/010 (member-name boundary), RVW-225 (created_at), RVW-226 (participant order), RVW-227 (rollback masking), RVW-228 (messages from constants), RVW-229 (vacuous asserts), RVW-230 (TST-002 cases / TST-020 wording), RVW-232 (comment path).
- **Deferred (open, non-blocking):** RVW-218 (route-level TST-013/022 → sprint 2 with TASK-004), RVW-231 (remove the `items` entity in the UI task), RVW-233 (`created_at` marker), RVW-234 (`npm audit` in CI), RVW-235 (a11y tracking), RVW-236 (campaign env metadata).
- **All 3 HIGH resolved.** Open HIGH+MEDIUM: 1 (RVW-218, partial). Tests: 19/19 pass.

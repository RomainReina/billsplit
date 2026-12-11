---
gse:
  type: review
  sprint: 3
  branch: gse/sprint-03/feat/ui
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-008]
    implements: [REQ-007, REQ-103]
    decided_by: [DEC-019]
---

# Review — Sprint 3 (TASK-008, the first BillSplit page)

**Review execution: isolated.** Seven perspectives ran in fresh, read-only sub-agent contexts against `git diff gse/sprint-03/integration...gse/sprint-03/feat/ui` (4 commits): code-reviewer, security-auditor, requirements-analyst, architect, test-strategist (IMPL tier), ux-advocate, and — separately — devil-advocate (P16).
**DA execution: isolated.**

> **Merge note.** Findings below are merged and renumbered RVW-1401… from the reviewers' raw ids. Each entry lists the originating `perspective`(s); duplicates are collapsed onto the higher severity.

## Summary

| Severity | Count |
|---|---|
| **CRITICAL** | 1 |
| **HIGH** | 3 |
| **MEDIUM** | 17 |
| **LOW** | 16 |
| **Total** | **37** |
| AI-INTEGRITY | 14 |

**TASK-008 → `fixing`** (HIGH/MEDIUM findings). **DELIVER is blocked** until the HIGH/CRITICAL set is resolved or dismissed by an explicit DEC.

The implementation is **functionally sound**: DES-006 (text-node rendering, served-CSS-only under the CSP), DES-007 (single `src/api.ts` boundary — machine-enforced by TST-039), and DES-008 (re-read after mutation) are all implemented and respected; typecheck passes; **58/58 tests** green; no hallucinated API/contract usage. The failures are **verification and process, not fabrication** — and the review found that several of the sprint's *self-certified* "0 HIGH" in-activity passes did not hold up under an independent look.

---

## CRITICAL

```
RVW-1401 [CRITICAL] — TST-036 does not verify REQ-007 AC4; it asserts a value no valid ledger can produce
  severity: CRITICAL (escalated from HIGH under P15 — the claim had been self-certified as covered)
  perspective: devil-advocate, code-reviewer, test-strategist
  location: tests/App.test.tsx TST-036; test-strategy.md TST-036; reqs.md REQ-007 AC4
  finding: AC4 requires "their sum is 0.00". The fixture is Alice +5500 / Bob −2000 (sum +3500) and the
           test asserts `Sum: 35.00` — a sum no valid ledger (REQ-002, "sum to exactly 0") can produce.
           The named claim "balances sum to 0.00" is contradicted by the test that carries its name. No
           UI test anywhere asserts a non-empty balance set summing to 0; the "no expenses → 0.00" clause
           is likewise unexercised.
  impact: the product's core invariant has no UI-level verification while the docs report it covered —
           false certainty (P15's most dangerous mode).
  suggestion: re-fixture to a real ledger (Alice +6000 / Bob −3000 / Carol −3000) and assert `Sum: 0.00`;
           add a members-present / no-expenses case asserting each row shows 0.00.
  task: TASK-008
  status: open
```

## HIGH

```
RVW-1402 [HIGH] — The "atdd" claim is unsupported by the commit history
  perspective: devil-advocate
  location: .gse/plan.yaml + .gse/status.yaml produce note vs commit 87751c9
  finding: config `testing.strategy: auto` ⇒ atdd for this code task (traces REQ-007 with criteria). atdd
           requires the acceptance test written first, seen failing, committed as `gse(sprint-NN/test)`,
           then the code. Commit 87751c9 changed src/App.tsx, src/api.ts, src/style.css, tests/App.test.tsx
           AND tests/policy.test.ts in ONE commit; there is no `…/test` commit and no recorded red run.
  suggestion: either do the red-first step and record it, or record the truth ("test-after") in the
              produce notes — do not label it atdd.
  task: TASK-008 ; status: open
```

```
RVW-1403 [HIGH] — Recorded test/coverage figures are inconsistent and wrong
  perspective: devil-advocate
  location: plan.yaml produce note (57/57 · 97.94%) vs backlog.yaml test_evidence (58/58 · 97.94%) vs measured
  finding: three sources, two numbers, none exact. Measured on the branch: 58 tests (11 files), statements
           97.99% (producer froze the figure at commit c8d19c9, before commit 5c7a6e4 added TST-041).
  suggestion: re-run once on the frozen review SHA and record ONE authoritative figure; never reuse a
              pre-change number.
  task: TASK-008 ; status: open
```

```
RVW-1404 [HIGH] — TASK-008 was finalised before the AC7 work landed; Scope Reconciliation was skipped
  perspective: devil-advocate
  location: commits c8d19c9 → 5c7a6e4; plan/status "Scope Reconciliation skipped (no activity_start_sha)";
            config git.strategy: worktree
  finding: c8d19c9 set TASK-008 `review` / "budget 2/2" at 08:43:41; 5c7a6e4 then added the Expenses section
           + REQ-007 AC7 + TST-041 at 08:45:08 — after the task was declared finished. PRODUCE also ran
           branch-only instead of the configured worktree, so activity_start_sha was never set and P6 Scope
           Reconciliation — the control built to catch out-of-plan additions — was skipped. No DEC- for the
           deviation.
  suggestion: record activity_start_sha, run Scope Reconciliation, re-finalise TASK-008 against the AC7 SHA,
              and record a DEC- for the worktree deviation.
  task: TASK-008 ; status: open
```

## MEDIUM

```
RVW-1405 [MEDIUM] — Design drift: the page builds four sections; DES-006/DEC-019/REQ-103 still say three
  perspective: architect, requirements-analyst
  location: design.md §DES-006; .gse/decisions.md DEC-019; src/App.tsx (Expenses section); src/App.tsx header
  finding: DES-006 and DEC-019 fix the page at three sections; the implementation renders four (the Expenses
           list, REQ-007 AC7). DEC-019 records its own review trigger — "if the page needs more than three
           sections, …" — which has now fired without the decision being revisited. REQ-103, the REQ-007
           traceability row and TST-033/TST-040 carry the same stale count.
  suggestion: amend DES-006 to four sections and record a short DEC (or amend DEC-019); realign REQ-103's
              wording, the matrix row and TST-033/TST-040; fix the App.tsx/test headers.
  task: TASK-008 ; status: open
```

```
RVW-1406 [MEDIUM] — P6 traceability not wired: REQ-007/REQ-103 show no design/test links although both exist
  perspective: requirements-analyst, devil-advocate
  location: reqs.md REQ-007 `tested_by (—)`, REQ-103 `tested_by (—)`, Traceability Matrix Tests/Design "—";
            test-strategy.md header still "6 acceptance criteria … TST-033..TST-040"; two tests labelled TST-033
  finding: DESIGN and TESTS completed, yet the REQ records and matrix claim no tests/design. The DELIVER
           REQ→TST coverage gate reads this as uncovered; the strategy header is pre-AC7; the TST-033 label
           is duplicated.
  suggestion: set REQ-007 tested_by (TST-033..038, TST-041) + Design (DES-006/007/008); REQ-103 tested_by
              (TST-040) + Design (DES-006); fix the matrix and the header; give the two TST-033 tests distinct ids.
  task: TASK-008 ; status: open
```

```
RVW-1407 [MEDIUM] — src/api.ts is 0% covered behind the mock; a wire typo is invisible to the suite
  perspective: test-strategist
  location: src/api.ts (16-83); backlog TASK-008.test_evidence (code_coverage 97.94)
  finding: App.test.tsx mocks ../src/api wholesale, so none of errorMessage()/fetchMembers/addMember/
           fetchExpenses/addExpense/fetchBalances executes. Vitest only counts loaded files, so the report
           reads 97.94% (whole project) while the touched client layer is 0% (forcing include → src 62.85%).
  suggestion: add a client test (stub global.fetch) asserting each function's URL/method/body and that
              errorMessage() surfaces {error}; enable coverage.include.
  task: TASK-008 ; status: open
```

```
RVW-1408 [MEDIUM] — REQ-007 AC5's expense-side paths are unverified; TST-037 asserts a fabricated string
  perspective: test-strategist, devil-advocate
  location: tests/App.test.tsx TST-037; src/App.tsx lines 58, 112, 185 uncovered
  finding: TST-037 only rejects addMember, and asserts the invented string "name is required" (the real API
           literal is "name must have 1 to 60 characters"), so it cannot detect a client/server message
           mismatch. onAddExpense's catch (zero participants, invalid amount, empty/over-long description),
           the load-error path and the payer <select> onChange are never exercised.
  suggestion: add tests that submit an expense rejected with the REAL literals, that change the payer, and
              that trigger the load-error path.
  task: TASK-008 ; status: open
```

```
RVW-1409 [MEDIUM] — TST-040 declared but backed by no test and no sprint evidence
  perspective: test-strategist, code-reviewer
  location: test-strategy.md TST-040; docs/sprints/sprint-03/test-reports/ (absent); docs/ui-screenshot.png (untracked)
  finding: deterministic check — TST-033..039 and TST-041 appear in tests/; TST-040 (manual e2e, REQ-103) does
           not, and no test-reports/ exists for sprint 3. The screenshot exists only untracked, outside the sprint folder.
  suggestion: capture/attach the TST-040 screenshot into test-reports/ with a TCP- entry, or record the evidence
              as pending (do NOT automate in jsdom).
  task: TASK-008 ; status: open
```

```
RVW-1410 [MEDIUM] — "No data" and "not loaded yet" are indistinguishable: false empty states on every load
  perspective: ux-advocate
  location: src/App.tsx (empty state sections)
  finding: members/expenses/balances initialise [] and the first read is async, so every load first renders
           "No members yet…", "Add a member first…", "No expenses yet…". No loading state, aria-busy or
           role="status". A user may read the ledger as wiped and re-add a member (names need not be unique).
  suggestion: one status state ("loading" | "ready" | "error"); render "Loading…" until the first read settles;
              render empty-state copy only when ready && zero rows.
  task: TASK-008 ; status: open
```

```
RVW-1411 [MEDIUM] — Every error the page can show is a raw API literal (snake_case fields, bare HTTP status)
  perspective: ux-advocate, devil-advocate
  location: src/App.tsx error setters → src/api.ts → server/app.ts / validation.ts
  finding: users see "amount_cents must be an integer between 1 and 100000000", "participant_ids must be a
           non-empty array", "expense limit of 200 reached", "internal error", "request failed", and bare
           "GET /api/members: 500". REQ-007 AC5 is literally satisfied, but the usability goal behind it is not.
  suggestion: map known literals to user sentences at the UI boundary ("Enter an amount greater than 0."),
              keeping the raw text as the fallback.
  task: TASK-008 ; status: open
```

```
RVW-1412 [MEDIUM] — No client-side validation: an empty amount silently becomes 0.00; fields have no required/maxLength
  perspective: ux-advocate
  location: src/App.tsx parseEurosToCents / forms
  finding: parseEurosToCents("") === 0 → posts amount_cents 0, refused server-side (jargon message). Native
           min never fires on an empty field; description/name have no maxLength (60/200 server-side only);
           participant_ids defaults [] and the fieldset carries no "at least one" marker.
  suggestion: add required to name/description/amount, maxLength 60/200, an explicit empty-amount check, and
              label participants "choose at least one" (or default to all).
  task: TASK-008 ; status: open
```

```
RVW-1413 [MEDIUM] — In-flight submissions and successful writes are never announced (no aria-live/aria-busy)
  perspective: ux-advocate
  location: src/App.tsx busy → disabled; src/style.css opacity .55
  finding: while a request runs the button only dims; on success the draft clears with no "added" status. No
           aria-live/aria-busy/aria-invalid anywhere in src/. WCAG 4.1.3 (Status Messages, AA) expects async
           state to be programmatically determinable.
  suggestion: swap the button label while busy, set aria-busy on the form, add a role="status" region, and
              disable the fields (or keep the draft) during the request.
  task: TASK-008 ; status: open
```

```
RVW-1414 [MEDIUM] — A failed refresh after a successful write reads as success
  perspective: ux-advocate
  location: src/App.tsx reload() catch → loadError; member/expense handler clear-then-reload
  finding: reload() never throws (it writes loadError), so when the POST succeeds but the re-read fails the
           form field is already cleared, no error appears beside the form, and the only signal is an alert at
           the very top — the user believes the write worked and reads a stale list.
  suggestion: give the post-write refresh its own failure path — say so in the form's alert, keep the draft,
              offer retry.
  task: TASK-008 ; status: open
```

```
RVW-1415 [MEDIUM] — Errors are not associated with the offending field (no aria-invalid/describedby, no visual marking)
  perspective: ux-advocate
  location: src/App.tsx member/expense forms
  finding: errors render as a bare <p role="alert"> outside the form; the offending input keeps its border and
           carries no aria-invalid / describedby link. WCAG 3.3.1 (Error Identification, A) expects the item in
           error to be identified.
  suggestion: carry an {field, message} mapping, set aria-invalid + aria-describedby, render the message beside
              the input (or lead the alert with the field name) and give the error state a distinct border.
  task: TASK-008 ; status: open
```

```
RVW-1416 [MEDIUM] — Input/select borders are 1.92:1 against the page (below the 3:1 non-text minimum)
  perspective: ux-advocate
  location: src/style.css 5 (input, select { border: 1px solid #bbb })
  finding: white controls on a white page; #bbb on #fff = 1.92:1, below WCAG 2.1 SC 1.4.11. Candidates measured:
           #949494 = 3.03:1, #767676 = 4.54:1.
  suggestion: darken the control border to ≥3:1 (one line). Accessibility is deferred to TASK-012 — natural first item there.
  task: TASK-008 ; status: open
```

```
RVW-1417 [MEDIUM] — Client-side euro→cents conversion can silently lose a cent and is entirely untested
  perspective: devil-advocate
  location: src/App.tsx parseEurosToCents (22-26)
  finding: Math.round(Number(value.replace(",", ".")) * 100) — "1.005" → 100.4999… → 100 (a 1-cent loss);
           "8.165" → 816; "" → 0; "1,234.56" → NaN → JSON null. No TST covers rounding/comma/empty/non-numeric.
  suggestion: parse as an integer string (split on the decimal separator; reject >2 decimals), removing float
              math; add TSTs for "1.005", "10,50", empty, non-numeric.
  task: TASK-008 ; status: open
```

```
RVW-1418 [MEDIUM] — AC7 was appended to an already-approved Must REQ with no re-approval and an unfounded "zero budget" claim
  perspective: devil-advocate, requirements-analyst
  location: reqs.md REQ-007 AC7 (+ Changed); plan.yaml scope_changes (budget_impact "0")
  finding: a new section, a retroactive criterion and a TST were added at the user's request, asserted to fit
           the 2-pt estimate with no measurement; an `approved` requirement was edited post-approval. P7/P8 treat
           scope-shaping change as consequence-visibility territory, not a silent append.
  suggestion: size AC7 honestly; re-approve REQ-007 (or record a DEC-), and state fit with a measurement.
  task: TASK-008 ; status: open
```

```
RVW-1419 [MEDIUM] — Dev-flow CSP defect left unfixed, untracked, and contradicted by preview.md and README
  perspective: devil-advocate
  location: plan/status preview note "npm run dev blanks" vs preview.md (renders) vs README.md "npm run dev … reloaded"
  finding: the CSP blocks Vite's inline dev preamble so the documented dev command blanks; production is fine.
           It was not fixed, not tracked as a TASK, not added to Known limits, and preview.md still advertises the
           broken command. DES-006's CSP claim holds for production but is silently false for the documented dev loop.
  suggestion: open a TASK (or fold into TASK-011 / TASK-019), fix preview.md + README known limits — keep the CSP itself un-loosened.
  task: TASK-008 ; status: open
```

```
RVW-1420 [MEDIUM] — Unvalidated assumptions: default payer and the "raw API message" stance
  perspective: devil-advocate
  location: src/App.tsx payer default = members[0]; Number(payerId); raw messages shown
  finding: the payer auto-defaults to the first joined member (an assumption neither REQ-007 nor the design records);
           Number("") === 0 if the field is empty/stale → a 400 with a raw field-name message.
  suggestion: confirm the payer default with the user; decide whether API literals are the user-facing copy or need a mapping layer.
  task: TASK-008 ; status: open
```

```
RVW-1421 [MEDIUM] — The sprint's in-activity "0 HIGH" self-reviews are self-certified; the counters are documented unreliable
  perspective: devil-advocate
  location: reqs.md RVW-1101..1107; design.md RVW-1201..1203; preview.md RVW-1301..1307 vs status.yaml invalidation notices
  finding: each "0 HIGH / N MEDIUM / M LOW" pass was produced and closed by the same agent in the same activity,
           with no independent check; status.yaml itself records that the P16 counters "silently failed to fire"
           all sprint. "0 HIGH" must be read as unverified, not clean — this DA pass is the first independent check.
  suggestion: record these findings against the self-review claims; treat the sprint's review outcomes as provisional until independent passes complete.
  task: TASK-008 ; status: open
```

## LOW

| ID | severity | perspective | finding |
|---|---|---|---|
| RVW-1422 | LOW | code-reviewer, architect, devil-advocate | Dead starter client code in `src/api.ts` (`Item`/`fetchItems`/`createItem`), unused by `src/`; either remove (TASK-010) or mark deliberately retained. |
| RVW-1423 | LOW | code-reviewer | Duplicated error-guard boilerplate (7×) in `src/api.ts` — extract a `request<T>()` helper. |
| RVW-1424 | LOW | code-reviewer | API responses declared, not validated (`res.json()` is `any`); no runtime shape check. |
| RVW-1425 | LOW | code-reviewer, architect | Stale comments: `src/App.tsx` header says "three sections"; `tests/App.test.tsx` header says "TST-033 .. TST-038". |
| RVW-1426 | LOW | code-reviewer, security-auditor | DES-006's controls are only partly enforced statically: TST-021 scans a single literal (`dangerouslySetInnerHTML`); no policy for `innerHTML`/`outerHTML`/`eval`/inline `style={{…}}`. |
| RVW-1427 | LOW | code-reviewer | Balances empty state is keyed on member count, not expense count → misleading copy. |
| RVW-1428 | LOW | ux-advocate | Unknown-member fallback renders a raw id ("#3"). |
| RVW-1429 | LOW | ux-advocate | No `<noscript>` fallback; a failed bundle leaves a blank page. |
| RVW-1430 | LOW | devil-advocate | State drift at the PRODUCE close: `task_status_snapshot` still `TASK-008: planned`; `current_phase` still LC01; `plan.yaml.updated`/`coherence.last_evaluated` not bumped. |
| RVW-1431 | LOW | devil-advocate | Temporal/env fragility: `node:sqlite` experimental; unpinned `node:22-alpine`; local evidence on Node 26 (TASK-019). |
| RVW-1432 | LOW | ux-advocate | Amounts have no currency symbol while the label says "euros"; the "Sum" line is unlabelled. |
| RVW-1433 | LOW | ux-advocate | Add-member button labelled "Add" (ambiguous vs "Add expense"). |
| RVW-1434 | LOW | ux-advocate | Focus not returned to the input after a successful add. |
| RVW-1435 | LOW | ux-advocate | Touch targets < 44px and a 60-char name can widen the payer select past the column (REQ-103 desktop-only → TASK-012). |
| RVW-1436 | LOW | requirements-analyst, code-reviewer | TASK-008 backlog entry not re-synced (implements REQ-103 missing; acceptance summary omits the expenses list); REQ-007/REQ-103 matrix cells stale. |
| RVW-1437 | LOW | (review hygiene) | The devil-advocate left an untracked `coverage-verify/` directory — remove it or gitignore it. |

---

## Fix Pass (/gse:fix, 2026-12-11)

| ID | severity | resolution |
|---|---|---|
| **RVW-1401** | CRITICAL | **FIXED** — `TST-036` re-fixtured to a zero-sum ledger (Alice +6000 / Bob −3000 / Carol −3000) asserting `Sum: 0.00`; a second case asserts 0.00 per member with no expenses. REQ-007 AC4 is now verified at the UI. |
| **RVW-1402** | HIGH | **RESOLVED BY RECORDING** — the produce note corrected: the acceptance test and the code were committed together; recorded as **test-after**, not atdd. |
| **RVW-1403** | HIGH | **FIXED** — one authoritative figure recorded on the review SHA: **59/59 tests (11 files)**; `src/**` coverage **62.85%** stmts (App.tsx 92.95%, api.ts 0% — mocked). |
| **RVW-1404** | HIGH | **FIXED** — Scope Reconciliation run (baseline `0e2ee15`); the branch-only deviation recorded as **DEC-020**. |
| **RVW-1406** | MEDIUM | **FIXED (doc half)** — REQ-007 `tested_by (TST-033..038, 041)` + Design cells (DES-006/007/008); REQ-103 `tested_by (TST-040)` + Design (DES-006); test-strategy header corrected to 7 ACs / TST-033..041. The two `TST-033` test-case labels remain (one TST, two cases) — cosmetic. |

**Remaining open:** RVW-1405..1421 (17 MEDIUM) and RVW-1422..1437 (16 LOW) — carried, not fixed in this pass (the user scoped the fix to CRITICAL + HIGH). The MEDIUM set is the strongest candidate for a follow-up task (traceability wiring, `src/api.ts` tests, AC5 expense-path tests, the in-scope UX items).

## AI Integrity Findings (P16)

Findings tagged `[AI-INTEGRITY]`: RVW-1401, RVW-1402, RVW-1403, RVW-1404, RVW-1405, RVW-1406, RVW-1408, RVW-1410, RVW-1411, RVW-1414, RVW-1417, RVW-1418, RVW-1419, RVW-1420, RVW-1421, RVW-1430, RVW-1431 (17).

**Escalation (P15):** RVW-1401 is a *"Verified but wrong"* candidate — the AC4 coverage was asserted as complete while the test asserts the opposite. It is escalated to **CRITICAL**.

**Devil's-advocate verdict:** no hallucination found in API contracts, hooks or versions — the code builds against real endpoints and the shapes match the server. The failures are **verification and process**, not fabrication.

**Escalation contract (P16):** at least one HIGH must be **fixed, dismissed with a DEC-, or raised to the user** before any further patch on this task proceeds (`/gse:fix`).

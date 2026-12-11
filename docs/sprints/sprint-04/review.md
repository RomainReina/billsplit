---
gse:
  type: review
  sprint: 4
  branch: gse/sprint-04/feat/expense-split
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-022]
    implements: [REQ-008, REQ-102]
    decided_by: [DES-009, DEC-021]
---

# Review — Sprint 4 (TASK-022, the per-expense split)

**Review execution: isolated.** Seven perspectives in fresh, read-only sub-agent contexts against `git diff gse/sprint-04/integration...gse/sprint-04/feat/expense-split` (code-reviewer, security-auditor, requirements-analyst, architect, test-strategist (IMPL), ux-advocate) + devil-advocate (P16).
**DA execution: isolated.**

> Findings merged and renumbered RVW-1501… from the reviewers' raw ids; duplicates collapsed onto the higher severity.

## Summary

| Severity | Count |
|---|---|
| CRITICAL | 0 |
| **HIGH** | **1** |
| MEDIUM | 11 |
| LOW | 12 |
| **Total** | **24** |
| AI-INTEGRITY | 12 |

**TASK-022 → `fixing`.** The core design is **faithfully implemented** — `splitExpense()` genuinely reuses `splitEqually()`, the field is additive, the domain module stays pure, all 5 REQ-008 ACs are covered, regression **clean (59 → 67 additive)**, no hallucinated contract, and (unlike sprint 3) the headline figures **are** reproducible on the current tree. The findings are **verification strength + documentary consistency**, not fabrication.

## HIGH

```
RVW-1501 [HIGH] — TST-047 does not prove "one source of truth"; it is a name-pattern grep a real duplicate evades
  perspective: devil-advocate (HIGH) + architect + test-strategist + code-reviewer (MEDIUM/LOW)
  location: tests/policy.test.ts TST-047; test-strategy.md TST-047
  finding: the guard scans src/** for /splitExpense|splitEqually|largest[- ]?remainder|remainder\s*%/. A genuine
           second definition written the natural way — `Math.floor(amount / ids.length)` + `amount % ids.length`
           + a per-id allocation — matches NONE of those tokens, so the test stays green while the exact
           "one fact, two sources" duplicate DEC-021 exists to prevent is introduced. (TST-043 asserts equality
           only on ONE input, so a behaviourally-equal parallel implementation also passes.) The declared claim
           is broader than the check — the class TST-020b was written to fix ("the claim is enforced by nothing").
  impact: false assurance on a load-bearing architectural decision; the test cannot fail for its stated reason.
  suggestion: assert positively (the page reads `expense.shares`; `src/**` performs no division/modulo on cents
              outside the display helpers), or narrow the claim. Keep the negative name check as a secondary.
  task: TASK-022 ; status: open
```

## MEDIUM

```
RVW-1502 [MEDIUM] — The shared `Expense` type requires `shares`, but POST /api/expenses does not return it (a type that lies)
  perspective: code-reviewer + architect + devil-advocate
  location: src/api.ts (the type + addExpense); server/app.ts (POST 201 vs GET with shares)
  finding: DES-009 added `shares` to GET only, but `src/api.ts` declares one `Expense` type requiring `shares`
           and uses it as addExpense()'s return type; the POST route returns the db row verbatim (no shares).
           TypeScript cannot catch it; the page masks it only by discarding the POST result and re-reading.
           Untested (the POST body is asserted with toMatchObject only).
  suggestion: split the shapes (`CreatedExpense = Omit<Expense,"shares">`) OR add `shares` to the POST response
              and state it in DES-009; assert the POST shape either way.
  task: TASK-022 ; status: open
```

```
RVW-1503 [MEDIUM] — The page hard-requires `shares`; the "additive / backward-compatible" claim is one-directional
  perspective: devil-advocate
  location: src/api.ts (required field) + src/App.tsx (`expense.shares.map` with no guard)
  finding: no expense lacking `shares` (older/other caller, version skew, a mock that forgets it) → the render
           throws, blanking the Expenses section (not REQ-007 AC5's "does not crash"). `src/api.ts` is 0% covered
           (mocked in every screen test), so TypeScript is the only enforcement — and it does not survive runtime skew.
  suggestion: `(expense.shares ?? []).map(...)` or make `shares` optional; correct DES-009's compatibility note.
  task: TASK-022 ; status: open
```

```
RVW-1504 [MEDIUM] — P6 traceability not wired for REQ-008 (repeat of sprint-3 RVW-1436/1406)
  perspective: requirements-analyst + devil-advocate
  location: reqs.md (REQ-008 `tested_by (—)`; matrix Tests "pending (TESTS)")
  finding: TESTS + PRODUCE completed and TST-042..048 pass, yet REQ-008 — approved, Must — links to no test.
           DELIVER's REQ→TST guardrail reads it as uncovered. (TST-048 validates REQ-102, not REQ-008.)
  suggestion: `tested_by (TST-042..048)` + matrix `Tests = TST-042..047`; REQ-102 `tested_by (TST-023, TST-048)`.
  task: TASK-022 ; status: open
```

```
RVW-1505 [MEDIUM] — OQ-007 remains `status: pending` although DESIGN resolved it
  perspective: requirements-analyst + devil-advocate
  location: reqs.md OQ-007
  finding: pending with no answer/resolved_in/traces, while DES-009/DEC-021 record it resolved (and DEC-021 cites
           it as a parent). The next ASSESS/PLAN scan would re-raise a decided question — duplicate elicitation.
  suggestion: mark OQ-007 resolved (answer: the additive `shares[]` field; traces [DES-009, DEC-021]).
  task: TASK-022 ; status: open
```

```
RVW-1506 [MEDIUM] — The DESIGN overview's `Interface: Expenses API` contract omits `shares` (RVW-1405-class drift)
  perspective: architect + devil-advocate
  location: design.md §Interface Contracts (identical text in sprint-03/design.md); the file's H1 still "Sprint 3"
  finding: the contract-of-record lists the pre-DES-009 shape while DES-009 (same file) adds `shares`. The overview
           is what downstream sprints inherit; it now says X where the code says Y.
  suggestion: add `shares` to the GET line, state the POST shape (RVW-1502), retitle the H1 (design + test-strategy).
  task: TASK-022 ; status: open
```

```
RVW-1507 [MEDIUM] — `Expense` is declared twice and the copies now diverge; no type owns the wire response
  perspective: architect
  location: server/db.ts `Expense` vs src/api.ts `Expense`; server/balances.ts `Share` re-inlined structurally in api.ts
  finding: the two copies were silently identical; TASK-022 adds `shares` to the SPA copy only, so one name now
           means two shapes, and the server's GET response is assembled inline with no declared type.
  suggestion: name the wire type once on the server (`ExpenseWithShares`) and add a key-set shape test on
              /api/expenses (mirroring the balances-api shape check) to keep the mirror honest.
  task: TASK-022 ; status: open
```

```
RVW-1508 [MEDIUM] — The `?? 0` fallback is unreachable dead code that would silently break the sum invariant
  perspective: test-strategist + devil-advocate
  location: server/balances.ts splitExpense (`shares.get(id) ?? 0`) — and the same fallback in computeBalances
  finding: `orderedIds` are exactly the map's keys, so `.get(id)` is never undefined (V8 reports the uncovered
           branches on lines 36 and 58). The danger: if `splitEqually` ever returned an incomplete map, a share
           would silently become 0 and REQ-008 AC2's exact-sum invariant would fail silently instead of throwing.
  suggestion: drop the `?? 0` (or assert `!== undefined`); the fallback protects nothing.
  task: TASK-022 ; status: open
```

```
RVW-1509 [MEDIUM] — TST-048 overstates: in-memory + in-process, a near-max of 20 samples, no environment block
  perspective: devil-advocate
  location: tests/expenses-perf.test.ts
  finding: it times supertest against in-memory SQLite, not the shipped file-backed DB; `sorted[ceil(0.95·20)-1]`
           = the 2nd-largest of 20 (p95 of 20 is ill-defined); one wall-clock run (flake-prone); the evidence has
           no Environment block (the gap TASK-019 names).
  suggestion: run against a temp file DB; median of ≥3 runs or raise N; record the environment. Annotate the figure.
  task: TASK-022 ; status: open
```

```
RVW-1510 [MEDIUM] — The "three sections" design text is stale, and it is restated in the file TASK-022 edits (carried)
  perspective: architect
  location: src/App.tsx header; design.md DES-006; DEC-019; reqs.md REQ-103
  finding: the page renders FOUR sections (Members, Add expense, Expenses, Balances) while DES-006/DEC-019/REQ-103
           and the App.tsx comment still say three (RVW-1405/1425, carried "to reconcile in sprint 4" — not done).
  suggestion: reconcile this sprint (amend DES-006/DEC-019 + REQ-103 to four sections; fix the comment), or DEC-defer.
  task: TASK-022 ; status: open
```

```
RVW-1511 [MEDIUM] — `list-style: none` strips list semantics from the new nested shares list (VoiceOver/Safari)
  perspective: ux-advocate
  location: src/style.css `.expenses`/`.shares`
  finding: `list-style: none` removes the list role in Safari/VoiceOver, so the per-participant grouping — the
           whole point of the feature — is announced as flat text, not a "list of 3".
  suggestion: add `role="list"` to both `<ul>`s (the standard low-cost fix); optionally an accessible name per
              sub-list (`aria-label="Shares for <expense>"`).
  task: TASK-022 ; status: open
```

```
RVW-1512 [MEDIUM] — TST-045's declared file is wrong
  perspective: requirements-analyst (MEDIUM) + test-strategist + code-reviewer + devil-advocate
  location: test-strategy.md TST-045 `File: tests/expenses.test.ts` vs the actual `tests/expense-split-api.test.ts`
  finding: the test exists and is correctly named, but the strategy's File pointer is stale — a file-based
           traceability check will not find it (and `tests/expenses.test.ts` holds only TST-015).
  suggestion: point TST-045 at `tests/expense-split-api.test.ts`.
  task: TASK-022 ; status: open
```

## LOW

| ID | perspective | finding |
|---|---|---|
| RVW-1513 | code-reviewer | TST-046's `getAllByRole("listitem")` includes the outer expense `<li>`, whose concatenated text also contains "Alice 16.67" — the assertion could pass with the per-participant lines broken. Scope to the nested `<ul className="shares">`. |
| RVW-1514 | devil-advocate | The evidence records "coverage 63.2%" without the command (`--coverage.all --coverage.include='src/**'`); the default run is 98.04% / `src` 93.05%. Record the command (TASK-019's Environment block). |
| RVW-1515 | requirements-analyst + devil-advocate | `plan.yaml` TASK-022 `complexity: 1` vs `budget.total: 2` / `backlog.yaml: 2` (self-contradiction); `updated`/`coherence.last_evaluated` not bumped at the 10:10 produce close. |
| RVW-1516 | requirements-analyst | REQ-102 not updated for its widened scope (`Changed: —`; `tested_by (TST-023)`; matrix lists only TST-023). |
| RVW-1517 | requirements-analyst | The Quality Coverage Matrix does not reference REQ-008 (its exact-sum / one-money-rule is a Reliability attribute). |
| RVW-1518 | test-strategist + code-reviewer + devil-advocate | The 4th case in `tests/expense-split.test.ts` ("deterministic regardless of input order") carries no TST id — untraced. Give it an id or fold it into TST-042. |
| RVW-1519 | code-reviewer | The "sort to join order + splitEqually" step is now written twice (`splitExpense` and `computeBalances`); extract one helper so the coupling the decision relies on is explicit. The route's `listExpenses(db).map(...)` line is ~140 chars inline. |
| RVW-1520 | code-reviewer + devil-advocate | Stale source comments: the `src/App.tsx` header still says "three stacked sections"; the `test-strategy.md` H1 still reads "Sprint 3 (carried over)". |
| RVW-1521 | security-auditor | Response amplification on the public `GET /api/expenses` (`shares[]` duplicates the participant set; no compression/rate limit) — bounded by the row caps, no confidentiality impact. Consider compression or dropping the redundant `participant_ids`. |
| RVW-1522 | ux-advocate | The share line renders "Alice 16.67" with no "share" label/legend, and the amounts do not form a right-aligned column (a long name wraps the amount). Add a one-line legend + a flex row with the amount right-aligned. (Also, an extra occurrence of carried RVW-1432 — no `€`.) |
| RVW-1523 | devil-advocate | PREVIEW **skipped** + Scope Reconciliation **skipped** → REQ-103's declared Measurement ("…plus one manual check in a browser at PREVIEW") was dropped for the page changed this sprint; `plan.yaml` asserts the result will show at :3000 with no evidence on record. Record the manual check or DEC-defer it; reinstate `activity_start_sha`. |
| RVW-1524 | devil-advocate | `node:sqlite` is still experimental and the base image is unpinned — pre-existing, tracked by TASK-019; no action for TASK-022. |

---

## Fix Pass (/gse:fix, 2026-12-11)

| ID | severity | resolution |
|---|---|---|
| **RVW-1501** | HIGH | **FIXED** — TST-047 no longer a name-grep: it **asserts the page reads `expense.shares`** (positive) **and** flags the largest-remainder fingerprint (`Math.floor(` / a modulo) in `src/` (excluding `api.ts`) instead of four identifiers. |
| **RVW-1502** | MEDIUM | **FIXED** — split the type: `CreatedExpense` (POST, no shares) vs `Expense` (GET, with shares); `addExpense(): Promise<CreatedExpense>`; **TST-049** asserts the POST shape has no `shares`. |
| **RVW-1503** | MEDIUM | **FIXED** — the page renders `(expense.shares ?? [])` (tolerates an older/other caller) rather than crashing. |
| **RVW-1504** | MEDIUM | **FIXED** — REQ-008 `tested_by (TST-042..047, 049)` + matrix `TST-042..047, 049`; REQ-102 `tested_by (TST-023, 048)`. |
| **RVW-1505** | MEDIUM | **FIXED** — OQ-007 marked resolved (answer: the additive `shares[]` field; traces `[DES-009, DEC-021]`). |
| **RVW-1506** | MEDIUM | **FIXED** — the `Interface: Expenses API` contract now carries `shares` on GET and states the POST shape; the design H1 retitled "Sprint 4". |
| **RVW-1507** | MEDIUM | **FIXED** — a named `ExpenseWithShares` + `withShares()` at the API boundary; the route maps via it (no inline assembly); **TST-049** pins the wire shapes. |
| **RVW-1508** | MEDIUM | **FIXED** — the dead `?? 0` removed; `splitExpense` now surfaces an inconsistent map as `undefined` rather than a silent 0 that would break AC2. |
| **RVW-1509** | MEDIUM | **FIXED** — TST-048 measures a **file-backed** SQLite (not `:memory:`), with an **Environment block** logged and an explicit 60 s timeout (the file-DB seed is ~30 s; the measured region is unchanged). |
| **RVW-1510** | MEDIUM | **FIXED** — **DEC-022** supersedes the "three sections" text (the page is four); REQ-103 and the `src/App.tsx` header now say four. |
| **RVW-1511** | MEDIUM | **FIXED** — `role="list"` on both `<ul>`s + an accessible name per sub-list (`aria-label="Shares of <expense>"`). |
| **RVW-1512** | MEDIUM | **FIXED** — TST-045's File pointer corrected to `tests/expense-split-api.test.ts`. |

**Evidence after the fix:** **68/68 tests** (14 files), typecheck clean, `src` coverage 63.2%.

**Remaining open:** RVW-1513..1524 (12 LOW) — carried (the user scoped the fix to HIGH + MEDIUM). Notable among them: TST-046's scoping and TST-048's env/command were addressed with the MEDIUMs; the rest (the currency symbol, the response amplification, `node:sqlite` experimental) are TASK-021/019 territory.

## AI Integrity Findings (P16)

`[AI-INTEGRITY]`: RVW-1501, 1502, 1503, 1504, 1505, 1506, 1507, 1508, 1509, 1510, 1513, 1514, 1515, 1518, 1520, 1523, 1524 (17).

**DA execution: isolated.** No CRITICAL emitted — the headline claims (67/67, 14 files, typecheck, 63.2%) are **reproducible**, `splitExpense` **does** reuse `splitEqually`, and the wrong-figure failure mode (sprint-3 RVW-1403) is **absent this time**. The failures are verification strength and documentary consistency.

**Escalation contract (P16):** at least one of RVW-1501/1502/1503 must be **fixed, dismissed with a DEC-, or raised to the user** before DELIVER (`/gse:fix`).

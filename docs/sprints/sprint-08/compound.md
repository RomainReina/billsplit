---
gse:
  type: compound
  sprint: 8
  branch: gse/sprint-08/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-008]
    implements: [REQ-007, REQ-008]
    decided_by: [DEC-030]
---

# Capitalization — Sprint 8

> **Alignment report:** [alignment.md](alignment.md).

## Axe 1: Project Capitalization

### What Went Well
- **The debt is cleared.** `review_findings_open` **16 → 3**, and the health score **rose** (6.9 → 7.3) *because findings closed* — the first time a sprint improved health by clearing debt rather than by ending.
- **The fixes are ordinary, valuable engineering:** a loading state, client validation, friendly error copy, `aria-busy`/`role="status"`, integer-cents parsing, one shared split helper, and the `src/api.ts` client tests. No ceremony.
- **`src/api.ts` is covered for the first time** (was 0% behind the mock).
- **The waves worked**: three focused commits, each green, no scrambling.

### What Could Be Improved
- **The debt took FIVE sprints to schedule.** It slid (sprints 4–7) because only demo-critical work was planned. A standing "debt tax" in the plan would have prevented that.
- **The over-policy budget (4/4)** was needed to fit both sets — recorded (DEC-030), but it shows the pool sizing, not the sprint sizing, was the problem.
- **The frozen-archive constraint** meant the fixes couldn't be marked `fixed` in the sprint-3/4 `review.md`; they're recorded by commit + `review_findings_fixed`. That's correct, but a future reader of those archives won't see the resolution.

### Patterns Discovered
- **Fix-in-waves** — group a debt set by *kind* (tests → UX → refactor), one commit each; each wave is independently green.
- **`orderedSplit()`** — one helper for the money rule, so the per-expense shares and the balances cannot drift (the coupling RSV-1519 asked for).

### Best Practices Confirmed
- **A regression test per fix** (TST-065/066) — the loading state and the validation are now pinned.
- **The renames were propagated** (the "Add member" button → its test), so the suite stayed honest.

### Learning Notes Generated
- None (pedagogy disabled).

### Technical Debt (flagged)
- **3 residual findings** (a manual screenshot, an AC re-approval note, a process item) — test/process, not code.
- Carried: the deprecated deploy app; TASK-012 (accessibility beyond sprint-3); the state-on-`main` drift (DEC-025).

## Axe 2: Methodology Capitalization

**Observations gathered:** 4 (1 MEDIUM, 3 LOW). Themes: **2**.

### Theme 1 — Debt slides when only features are planned *(MEDIUM)*
- **Effective:** the debt sprint finally cleared 16 findings; the waves kept it manageable.
- **Friction:** the debt carried for **four sprints** (S4–S7) and was only scheduled when it *became* the sprint. Nothing in the plan pushed it earlier; the health `review_findings` dimension stayed floored at **0** the whole time, hiding the growing backlog behind "carried".
- **Improvement proposal:** the PLAN Gate should surface a **debt counter** (open HIGH/MEDIUM findings) and propose a debt task when it exceeds a threshold — so debt is planned *before* it piles up, not only when the demo is "done".

### Theme 2 — The process/self-certification findings are not closeable by code *(LOW)*
- **Effective:** the code/UX/test findings are all fixed; the 3 residuals were correctly identified as **not code**.
- **Friction:** RVW-1408/1409/1418/1421-class items (a manual evidence capture, an AC re-approval, a self-review note) have no code fix — they need a **record** (attach the evidence, re-approve the REQ, note the process). Left as "open" they mislead the counter.
- **Improvement proposal:** distinguish **code findings** from **process findings** in `review.md` (a `kind:` field), so the `review_findings` health counter and the fix scope are honest — a process finding is resolved by a record, not a patch.

### Methodology section (routing)
- Observations: **4** · Themes: **2** · Route: *see the closure Gate below*.
- **Workflow ledger:** no raw sprint-8 coach observations (coach not invoked at the closes — the fidelity gap persists).

### Calibration falsifiability review
- **P16 pushback thresholds (3/5/8): never fired (8 sprints)** — counters unwritten.
- **Findings density:** S6 *not measured* (waived); S7 6.7/pt; **S8 n/a** (a fix sprint, no review).

## Axe 3: Competency Capitalization

**`pedagogy` disabled** by user choice; no LEARN proposal.
- **Skills demonstrated:** the user opened the debt sprint and cleared it in waves — a deliberate, sustained investment in quality over new features.
- **Competency map:** unchanged (no `/gse:learn` session).

## Integration (Axe 1 / Axe 2 / Axe 3)

- **Axe 1:** the fix-in-waves pattern and the `orderedSplit()` helper recorded. The 3 residual findings flagged (test/process).
- **Axe 2:** see the Gate below.
- **Axe 3:** no learning notes (pedagogy off); competency map unchanged.

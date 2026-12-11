---
gse:
  type: methodology-feedback
  sprint: 3
  status: exported
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-008]
---

# Methodology Feedback — Sprint 3 (local export)

## Summary
Five themes from six raw observations. Two are HIGH and independent: **in-activity review passes are self-certified** (the devil's advocate overturned three), and **the server's CSP makes the documented dev command (`npm run dev`) render blank**. Route chosen: **local export only** — no upstream submission this sprint.

## Themes

### 1 — In-activity review passes are self-certified (HIGH)
- **Observation.** REQS, DESIGN and PREVIEW each closed an "0 HIGH / N MEDIUM / M LOW" pass produced and dispositioned by the *same agent in the same activity*, with no independent check. The `/gse:review` devil's advocate — the sprint's first independent pass — overturned three of them (RVW-1401 CRITICAL: a test asserting the opposite of its acceptance criterion; RVW-1402: an unsupported atdd claim; RVW-1403: stale evidence figures).
- **Source.** `docs/sprints/sprint-03/review.md` §AI Integrity Findings; `reqs.md` RVW-1101..1107; `design.md` RVW-1201..1203; `preview.md` RVW-1301..1307.
- **Proposed improvement.** Make the in-activity pass's confidence explicit: an in-activity "0 HIGH" is *provisional* (self-certified), not clean, until the independent `/gse:review` confirms it. Surface that distinction in the activity close (a one-line label), so downstream readers do not treat "resolved in-activity" as independently verified.

### 2 — The server CSP makes the documented dev command render blank (HIGH)
- **Observation.** `server/app.ts` applies `Content-Security-Policy: default-src 'self'` to **every** response, including the Vite-middleware dev HTML (`server/index.ts`). Vite's dev page injects an **inline** React-refresh preamble that `default-src 'self'` blocks, so `$RefreshSig$` is undefined and the transformed modules throw → blank page. Production is unaffected (the built HTML has no inline script). The README still advertises `npm run dev`, and the sprint's `preview.md` said the page renders.
- **Source.** `server/app.ts:20/117-122`, `server/index.ts:24-28`, `README.md:10`, `preview.md`; discovered at PREVIEW, recorded at PRODUCE (RVW-1419).
- **Proposed improvement.** Either make the CSP dev-aware (allow `'unsafe-inline'` for `script-src`/`style-src` in non-production only) or document a dev workflow that builds first. ship the fix with the project, not as a silent gap.

### 3 — A branch/worktree deviation silently disables Scope Reconciliation (MEDIUM)
- **Observation.** `activity_start_sha` is recorded only in PRODUCE Step 2. Running branch-only (or in the main checkout) leaves it unset, and Step 4.5 then skips P6 Scope Reconciliation with a single Inform line — so the one control built to catch out-of-plan additions is bypassed by a strategy choice. This sprint added an unplanned section (the expenses list) with no reconciliation pass (RVW-1404).
- **Source.** `plan.yaml`/`status.yaml` produce notes; DEC-020.
- **Proposed improvement.** When the strategy is `branch-only`/`none`, still record a baseline (the current HEAD at task start) so Scope Reconciliation always runs; only skip when there is genuinely no git history.

### 4 — Evidence figures frozen before the last change (MEDIUM)
- **Observation.** The produce note recorded `57/57 · 97.94%` before the AC7 commit added `TST-041`; `backlog.test_evidence` recorded `58/58 · 97.94%`; the measured value was `59/59 · 97.99%` (whole project) / `62.85%` (`src/**`). Three sources, two numbers, none exact (RVW-1403).
- **Source.** `.gse/plan.yaml`, `.gse/status.yaml`, `.gse/backlog.yaml`; the review's re-run.
- **Proposed improvement.** Record test/coverage evidence **once, on the frozen artefact** (after the last commit of the task), and never reuse a pre-change figure. Consider having the task's last commit be the evidence commit.

### 5 — Process weight for a small sprint (LOW)
- **Observation.** One 2-pt task ran 10 activities (collect → … → compound) with several Gates confirming choices the plan had already fixed; a 1-task sprint still pays the full LC01+LC02+LC03 ceremony.
- **Source.** `status.yaml activity_history` (sprint 3); `plan-summary.md`.
- **Proposed improvement.** Consider a "small-sprint" variant that folds COLLECT+ASSESS and treats PREVIEW as conditional on new UI only — without weakening the REQS/TESTS guardrails.

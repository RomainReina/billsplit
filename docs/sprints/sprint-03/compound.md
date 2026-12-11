---
gse:
  type: compound
  sprint: 3
  branch: main
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-008]
    implements: [REQ-007, REQ-103]
    decided_by: [DEC-019, DEC-020]
---

# Compound — Sprint 3

## Axe 1 — Project Capitalization

### What Went Well
- **The page shipped and works.** TASK-008 delivered a real, wired page (members + add-member, add expense, expenses list, live balances) — 59/59 tests, coverage 62.85%, and the demo data renders correctly (Alice +55.00 / Bob −20.00 / Carol −35.00).
- **The design controls held.** DES-007 (the page reaches the server only through `src/api.ts`) and DES-008 (re-read after mutation) are machine-enforced (TST-039) or plainly implemented; DES-006's text-node rendering is enforced by TST-021 and proven at runtime by TST-038.
- **The review earned its cost.** The independent pass (7 perspectives + devil's advocate) caught three self-certified claims and one false acceptance-criterion test — none of which the in-activity self-reviews had seen.
- **Scope discipline held under user pressure.** The sprint stayed at exactly TASK-008, 2/2 pts, despite an emergent addition (the expenses list).

### What Could Be Improved
- **Self-certification of in-activity passes.** The REQS/DESIGN/PREVIEW "0 HIGH" passes were produced and closed by the same agent in the same activity; the devil's advocate overturned three of them. "0 HIGH" was **unverified**, not clean.
- **A test asserting the opposite of its criterion.** `TST-036` was named "balances sum to 0.00" but asserted `Sum: 35.00` — a false positive on the product's core invariant (RVW-1401, CRITICAL).
- **Evidence recorded before the change.** The produce note froze `57/57 · 97.94%` before the AC7 commit added TST-041 (RVW-1403).
- **A process deviation that disabled a control.** PRODUCE ran branch-only instead of the configured `worktree`, so `activity_start_sha` was never recorded and P6 Scope Reconciliation was skipped (DEC-020).
- **A pre-existing defect left untracked.** The dev-server CSP incompatibility (`npm run dev` blanks) was found at PREVIEW, documented, but not fixed, not tracked, and contradicted by `preview.md` and the README.

### Patterns Discovered
- **One scrollable page, stacked sections** (DES-006 / DEC-019) — cheap, demo-friendly, no router.
- **Single API boundary** (`src/api.ts`) — makes the page mockable (for tests) and enforceable (policy test).
- **Re-read after mutation** (DES-008) — the server stays the single source of truth; no local ledger.
- **Policy tests as design-control enforcement** (TST-021 text-node rendering, TST-039 the API boundary) — a structural rule documented in `design.md` is worth nothing until a static test fails when it is broken.

### Best Practices Confirmed
- Details-first acceptance criteria (Given/When/Then) made the test set derivable.
- The advisor-ticket flow (accept → link → close on delivery) worked cleanly (issue #4).
- Backup tags before every merge + the delivery tag kept rollback available.

### Learning Notes Generated
- None new (the pedagogy axis is disabled by user choice; no user-led evidence this sprint).

### Technical Debt (flagged for future sprints)
- **The dev-flow CSP defect** — `npm run dev` (Vite middleware) is incompatible with `Content-Security-Policy: default-src 'self'`; production is fine. Untracked (RVW-1419) → candidate for TASK-011/TASK-019.
- 16 MEDIUM review findings carried: traceability docs, `src/api.ts` tests (0% covered behind the mock), AC5 expense-path tests, in-scope UX items (loading-vs-empty, raw API literals, error–field association, border contrast).
- `docs/plan.md` is now on `main`, but the dev workflow's README still advertises `npm run dev`.

## Axe 2 — Methodology Capitalization

**Observations collected:** 6 raw → **5 themes**. Route: **local export only** (see the Gate).

| Theme | Severity | Observation (source) |
|---|---|---|
| Self-certification of in-activity review passes | HIGH | REQS/DESIGN/PREVIEW each closed "0 HIGH" produced by the same agent in the same activity; the devil's advocate overturned three (RVW-1401/1402/1403, RVW-1421). |
| Dev-server vs CSP incompatibility | HIGH | The server applies `default-src 'self'` to every response, including Vite's dev HTML; the inline HMR preamble is blocked → blank page. Found at PREVIEW, not fixed, not tracked (RVW-1419). |
| A branch/worktree deviation silently disables Scope Reconciliation | MEDIUM | `activity_start_sha` is only recorded in Step 2 of PRODUCE; running branch-only or in the main checkout leaves it unset → P6 Scope Reconciliation skips with only an Inform (DEC-020, RVW-1404). |
| Evidence figures frozen before the last change | MEDIUM | The produce note recorded a pre-AC7 count; three sources then disagreed (RVW-1403). |
| Process weight for a 1-task sprint | LOW | Promotion + REQS + DESIGN + PREVIEW + TESTS + PRODUCE + REVIEW + FIX + DELIVER + COMPOUND — 10 activities for one 2-pt task; several Gates asked the user to confirm choices the plan had already fixed. |

**Calibration falsifiability** — only **1** `plan-summary.md` archive carried a canonical `## Outcome Metrics` section (sprint 2); sprint 3's archive now makes 2. Below the ≥2 threshold at the time of the review, so the calibration review is **SKIPPED** (recorded, not silently omitted). Noted for sprint 4: the P16 pushback thresholds (3/5/8) again never confronted the sprint's acceptance run because the counters did not fire.

**Workflow ledger (Step 2.7):** the sprint-3 raw observations (this sprint's entries) are condensed into per-axis summaries appended in `status.yaml → workflow_observations[]`.

**Route chosen:** local export only → `docs/sprints/sprint-03/methodology-feedback.md`.

## Axe 3 — Competency Capitalization

- **Skills demonstrated (evidence):** crisp scope narrowing to one task; an informed sizing call (1 → 2 pts on the coach's advise); active disposition of every Gate (advisor ticket, preview variant, merge strategy, fix scope). The declared collaborative/intermediate profile matched the observed behaviour.
- **Concepts encountered:** acceptance-test-first (atdd) vs test-after — and the sprint's own mislabelling of it; the difference between an *implementation* test and an *acceptance-criterion* test (TST-036 asserted the opposite of AC4); policy tests as design enforcement.
- **Competency map:** no change persisted (pedagogy axis disabled; no user-led evidence to record — none is better than an invented one).
- **LEARN proposal (low-pressure):** *"Falsifiable acceptance criteria — why a test named 'sums to 0.00' that asserts 35.00 is worse than no test at all."* Offered in the canonical P14 5-option format; nothing persisted until the user answers.

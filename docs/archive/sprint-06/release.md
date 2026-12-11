---
gse:
  type: release
  sprint: 6
  version: "0.6.0"
  tag: v0.6.0
  commit: 35abdbe
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  review: "NOT RUN — delivered unreviewed (DEC-028)"
  traces:
    derives_from: [TASK-024, TASK-007, TASK-020]
    implements: [REQ-007, REQ-004, REQ-103]
    decided_by: [DES-011, DEC-026, DEC-027, DEC-028]
---

# Release v0.6.0 — Sprint 6

> **⚠ Delivered UNREVIEWED (DEC-028).** Sprint 6 shipped without a `/gse:review` pass, at the user's explicit choice (Override of the review-before-delivery guardrail; reason: *"do not review, we will do it next sprint"*). Every prior sprint's review caught a real defect — so treat the quality claims below as **agent-certified, not independently verified**. A review is scheduled for the next sprint (DEC-027) on this sprint's diff.

## Overview
Sprint 6 **makes the demo complete end-to-end**: the page now shows a **Settle-up section** (a button that reveals who pays whom), the persistence guarantee is **verified** by a test, and the **dev server renders** (`npm run dev`) again. The page has **five** sections now (DEC-026).

## What's New

### Features
- **TASK-024 — the Settle-up section** (REQ-007 AC8): a fifth section below Balances with a **button** that fetches `GET /api/settle-up` and lists **one line per payment** — payer → payee with the amount, in the endpoint's deterministic order (DEC-024), with the server's amounts (**no client arithmetic**). States: not-shown · list · *"Nothing to settle up."* · API error shown, no crash. (DES-011; DEC-026 amends DEC-022's four sections → five.) [REQ-007]
- **TASK-020 — the dev-server CSP** (RVW-1419): `npm run dev` renders again. `createApp(db, {dev})` selects a **dev CSP** that allows Vite's inline preamble; the **production CSP is byte-unchanged** (pinned by TST-061). [REQ-007/REQ-103]

### Improvements
- **TASK-007 — persistence verified** (REQ-004): the app already persisted (SQLite under `DATA_DIR` since sprint 1); this adds the **missing regression test** for the **restart** criterion (TST-062, a file-backed DB close/re-open). No production code changed (*test-after*).
- REQ-103's Metric updated `four` → **`five`** sections.

## Quality Summary

| Metric | Value |
|---|---|
| Tests | **84 / 84** (18 files) |
| Coverage | ~98% statements / lines (min 60%) |
| Review (TASK-024/007/020) | **NOT RUN** — delivered unreviewed (DEC-028) |
| Review findings open | none **this sprint** (no review); 16 carried sprint-3 MEDIUMs (TASK-021) + sprint-4/5 LOWs |
| Health | 6.7 (see `status.yaml`) |
| Security | dev-CSP relaxation is **dev-only**; production CSP asserted unchanged (TST-061) |

## Known Issues
- **Delivered UNREVIEWED (DEC-028)** — the sprint's three tasks were merged to `main` without a `/gse:review` pass; the review is deferred to the next sprint (DEC-027). **This is the headline known issue.**
- The **Settle-up list reflects the balances at click time**; adding an expense afterwards needs a second click (the button refreshes) — the documented trade-off of a click-to-fetch button (DES-011).
- **`npm run dev`** renders now, but only with `dev: !production` (production uses the strict CSP, unchanged).
- 16 carried sprint-3 MEDIUMs (TASK-021); sprint-4/5 LOW sets; accessibility deferred (TASK-012).
- Sprint-5's review findings (10 LOW) remain tracked.
- Process: sprint-6 feature branches were cut from a **lagging integration branch** and the `.gse/` state **diverged per branch** (both costs of the DEC-025 "state on `main`" drift); reconciled by one authoritative write. Recorded for COMPOUND Axe 2.

## Sprint History
- **Sprint 6 goal:** make the app work end-to-end — the Settle-up screen, persistence, the dev-CSP fix. **3 TASKs delivered** (TASK-024 1 pt + TASK-007 1 pt + TASK-020 1 pt) — full 3/3 budget.

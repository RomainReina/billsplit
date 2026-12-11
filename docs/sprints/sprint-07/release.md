---
gse:
  type: release
  sprint: 7
  version: "0.7.0"
  tag: v0.7.0
  commit: 4fa21fb
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-025, TASK-009]
    implements: [REQ-101, REQ-009]
    decided_by: [DES-012, DEC-029]
---

# Release v0.7.0 — Sprint 7

## Overview
Sprint 7 put BillSplit **online and documented**: the app is deployed to a **public address** (one container, ARM64, `/` answering 200 — advisory ticket #5), and the project ships a **README + 5–7 min demo script**. It is the **first online release** — the demo now runs anywhere, from a URL.

## What's New

### Features
- **TASK-025 — the first public deploy** (REQ-101): `https://miniproject-v05.gse.streamtex.org` — one linux/arm64 container on the course server, one HTTP port, the SQLite DB under **`/data`** (persistent across redeploys). Coolify build healthy; `/` HTTP 200; `/api/health` ok; `/api/settle-up` live. (DES-012.)
- **TASK-009 — the README + demo script** (REQ-009): pitch, how to run (dev **and** `NODE_ENV=production npm start`), the **live address**, the **known limits** (public/unauthenticated — fictitious data only; 50 members / 5,000 expenses; the ≤8-balance exact-settle-up boundary), the ethics/data declarations, and a **5-step demo script**. [REQ-009]

### Improvements
- The sprint-7 review (below) tightened the README's operational claims and TST-063, and reconciled the requirement/design traces.

## Quality Summary

| Metric | Value |
|---|---|
| Tests | **87 / 87** (20 files) |
| Coverage | ~98% stmts (min 60%) |
| Review (TASK-025 + TASK-009) | 0 CRITICAL + **2 HIGH** + 9 MEDIUM + 9 LOW — the 2 HIGH **and all 9 MEDIUM fixed** (RVW-1801..1811) |
| Review findings open | 9 LOW (sprint 7) + carried sprint-3/5/6 sets |
| Health | see `status.yaml` |
| Security | 0 HIGH; the shared token's blast radius **recorded** (DES-012); no secret committed; the deployed CSP is the unchanged production header |

## Known Issues
- **A duplicate, deprecated app** — `miniproject-learnerv05.gse.streamtex.org` still exists (no persistent `/data`; `tutor data` rejects the id). It is **not** the deliverable; the README documents it, and it should be removed by the trainer (no per-app delete exists in the deploy tool). *(RVW-1803.)*
- **Sprint-6's review was never run** — its delivery was skipped (DEC-027/028) and now **permanently waived** (DEC-029); the findings-density series has a hole at sprint 6. TASK-024/007/020 carry no independent review record.
- 9 LOW review findings tracked (RVW-1812..1820); carried sprint-3 MEDIUMs (TASK-021), sprint-4/5 LOWs.
- **The dev-CSP fix** (sprint 6) is in the deployed app; `npm run dev` renders only with `NODE_ENV` unset (the dev path).
- Carried: accessibility (TASK-012); the state-on-`main` drift (DEC-025).

## Sprint History
- **Sprint 7 goal:** put the demo online and document it — deploy + README. **2 TASKs delivered** (TASK-025 2 pts + TASK-009 1 pt) — full 3/3 budget. **Advisory ticket #5 answered.**

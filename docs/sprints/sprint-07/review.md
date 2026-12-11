---
gse:
  type: review
  sprint: 7
  branch: gse/sprint-07/docs/readme-demo
  scope: [TASK-025, TASK-009]
  review_execution: "isolated (requirements-analyst, test-strategist, security-auditor, devil-advocate) · N/A (code-reviewer/architect/ux — no app code or UI change this sprint)"
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-025, TASK-009, PLN-007]
    implements: [REQ-009, REQ-101]
    decided_by: [DES-012]
---

# Review — Sprint 7

> Scope: the sprint-7 diff — `README.md` + `tests/readme.test.ts` (branch `gse/sprint-07/docs/readme-demo`) and the deploy (`TASK-025`). **No application code changed.** Four perspectives with surface (requirements, test-strategist, security, devil's advocate); code-reviewer/architect/UX run N/A.
>
> **Verdict: 0 CRITICAL / 2 HIGH / 9 MEDIUM / 9 LOW.**

## Highlights (what passed)
- **REQ-009 AC1/AC2 satisfied** — the README has the pitch, how-to-run (dev+prod), the Live section, known limits; the demo script is ordered (members → add expense → expenses → balances → settle-up) and matches the code (`Show settle-up`/`Refresh`, `Nothing to settle up.`, the `Sum:` line). ✓
- **The live address is TRUE right now** — `curl` → **200** on `https://miniproject-learnerv05.gse.streamtex.org/`. ✓
- **Secrets safe** — `.env` untracked, git-ignored, absent from all history; `.dockerignore` excludes it from the image; `.gse/deploy.json` holds no secret. ✓
- **Regression clean** — 86/86. ✓

## Findings

### RVW-1801 [HIGH] — REQ-004 AC2 (restart persistence) is UNMET on the deployed app
- **perspective:** requirements-analyst
- **Location:** `docs/sprints/sprint-07/reqs.md` REQ-004 AC2; `README.md`; `design.md` DES-012
- **finding:** REQ-004 AC2 (approved, Must) — *"Given the server is restarted … the data is unchanged"*. The README admits the deployed app **resets on each redeploy** (no `/data` mounted, because `tutor data` rejects `learnerv05`). REQ-004 stays `approved` with no caveat and DES-012 still claims the DB *"survives redeploys"*. The gap is prose only — never reconciled at the requirement/design level. *(The project's recurring class: a Must capability self-certified as met while the deployed artefact does not meet it.)*
- **suggestion:** either (a) **deploy on a `/data`-mounted id (`v05`)** and re-point the README (fixes it outright — the `v05` app already persists), or (b) record a DEC accepting non-persistence + amend DES-012/REQ-004.
- **task:** TASK-025 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1802 [HIGH] — TST-063 self-certifies: the live address has no failing-capable guard (REQ-009 AC3)
- **perspective:** devil-advocate + requirements-analyst + test-strategist (merged)
- **Location:** `tests/readme.test.ts`; `README.md`; `test-strategy.md` TST-063
- **finding:** TST-063's URL assertion is `/https:\/\/[a-z0-9.-]+\.gse\.streamtex\.org|pending/i` — it passes for **any** `*.gse.streamtex.org` string *or* the word "pending". So a README pointing at a wrong/dead address passes; **REQ-009 AC3 is verified by no test**, only a prose claim. The README URL is also never checked against `.gse/deploy.json`'s recorded app. *(This is RVW-801/941/1401/TST-047's class again.)*
- **suggestion:** once deployed, drop the `|pending` escape; assert the README URL **equals** `deploy.json`'s healthy app URL; and either perform/gate the HTTP-200 check or state AC3 as deploy-verified.
- **task:** TASK-009 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1803 [MEDIUM] — Two live public apps; the canonical URL is ambiguous across artefacts
- **perspective:** devil-advocate + requirements-analyst + security-auditor (merged)
- **finding:** `deploy.json` records **two** healthy apps (`miniproject-v05`, `miniproject-learnerv05`); commit `e295749` says *"DEPLOYED — …v05"*; README + backlog evidence say `…learnerv05`. REQ-101 says *"one container"*. No DEC records the second deploy or which app is the deliverable — a second public read/write endpoint (and a data trap: `v05` persists, `learnerv05` resets).
- **suggestion:** decide the single canonical app, record it in a DEC, make README + backlog + deploy.json agree; tear down or document the duplicate.
- **task:** TASK-025 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1804 [MEDIUM] — The shared training token's cross-app blast radius is not recorded
- **perspective:** security-auditor
- **finding:** the deploy reads `COOLIFY_API_TOKEN` (the **shared course token** — write access to *every* learner app) from the git-ignored `.env`. No project artefact records this blast radius, and sprint-7 DESIGN has no Security Notes.
- **suggestion:** record it (DES-012 note or DEC): the token is server-wide, course-dedicated, revoked at end of course; recovery = re-run `/gse:deploy`; `--training-reap --all` clears learner apps.
- **task:** TASK-025 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1805 [MEDIUM] — The README's `npm start` is wrong ("as in the container")
- **perspective:** devil-advocate
- **finding:** the README shows `npm run build` + `npm start` *"as in the container"*, but `server/index.ts` selects production mode via `process.env.NODE_ENV === "production"`, and only the **Dockerfile** sets it. Bare `npm start` mounts the **Vite dev middleware** and serves source — not the built client. (The project's own `STACK.md`/sprint-3 notes already say `NODE_ENV=production npm start`.)
- **suggestion:** document `NODE_ENV=production npm start` (or set it in the `start` script).
- **task:** TASK-009 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1806 [MEDIUM] — The README's container DB path contradicts the Dockerfile
- **perspective:** devil-advocate + requirements-analyst (merged)
- **finding:** the README says the container's data is `./data/app.db`; in the container `DATA_DIR=/data` and `DB_FILE=miniproject.db`, so it is **`/data/miniproject.db`**. (`design.md`'s component diagram adds a third wrong name, `billsplit.db`.)
- **suggestion:** state both cases: *laptop: `./data/app.db` · container: `/data/miniproject.db`*; fix `design.md`.
- **task:** TASK-009 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1807 [MEDIUM] — The README advertises the data-losing app; `.env` contradicts its own guidance
- **perspective:** devil-advocate + requirements-analyst (merged)
- **finding:** the README's advertised address is the **non-persistent** `learnerv05`, and its remedy (*"set `DEPLOY_USER=v05`"*) is **not applied** — `.env` still holds `learnerv05`, so re-running `/gse:deploy` reproduces the non-persistent app (and risks a third duplicate). The source-of-truth config contradicts the README.
- **suggestion:** align `.env` with the chosen id (or document why it stays), update the README address, and record the decision.
- **task:** TASK-025/TASK-009 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1808 [MEDIUM] — The sprint-6 review trigger is now permanently unmet
- **perspective:** devil-advocate
- **finding:** DEC-028 said *"REVIEW runs on the already-merged diff in the next sprint"*; DEC-027 was then **amended to "skipped"**, and sprint 7's review covers only sprint-7. **TASK-024/007/020 reached `main` with no independent check, permanently.** The 6-sprint findings-density series has a hole.
- **suggestion:** run the sprint-6 review now (its diff is still reachable via the backup tags), or record an explicit, permanent waiver DEC.
- **task:** — · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1809 [MEDIUM] — TST-063's demo-step count is unscoped; the `pending` escape is a stale hole
- **perspective:** test-strategist
- **finding:** the step counter `readme.match(/\n[0-9]\.\s/g)` scans the **whole file** — a README with the demo steps deleted but ≥5 numbered lines elsewhere passes (verified). The `|pending` alternative passes a README with no address. TST-063 **is** falsifiable at section granularity (removing the section fails it) but not at content granularity.
- **suggestion:** slice from `## Demo script` to the next `\n## `, count `^[0-9]\.` there, and assert the five step keywords; drop `|pending` now that the app is deployed.
- **task:** TASK-009 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1810 [MEDIUM] — REQ-009 is `draft`, unlinked to design, and TASK-009 does not link it
- **perspective:** requirements-analyst
- **finding:** at review time REQ-009 is `draft` (not `reviewed`/`approved`); the Traceability Matrix Design column is `—` (though DES-012 `implements: [REQ-009]` — one-way); TASK-009's `traces.implements` is `[]`; REQ-009's `Traces: tested_by (—)` disagrees with the Matrix's `TST-063..`.
- **suggestion:** set REQ-009 `reviewed`; add `traces.implements: [REQ-009]` to TASK-009; reference DES-012 in the Matrix; reconcile `tested_by`.
- **task:** TASK-009 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1811 [MEDIUM] — The README rewrite silently deleted the "Ethics and compliance" section
- **perspective:** requirements-analyst
- **finding:** the starter README's `## Ethics and compliance` block (AI declaration / personal-data / licences / secrets) was removed with no REQ or DEC tracing the removal. REQ-009 mandates only pitch/run/live/limits — the deletion is an unrecorded scope change, and DEC-004's "fictitious data only" is now only partly covered by "No accounts".
- **suggestion:** restore the ethics/licence/secrets declarations, or record a DEC dropping it (keeping at least the "fictitious data only / `.env` never committed" note).
- **task:** TASK-009 · **status:** fixed · **fixed_by_commit:** a5123e4

### RVW-1812 [LOW] — The public-access disclosure drops DEC-004's "fictitious data only" obligation
- **perspective:** security-auditor · **suggestion:** add one line to "Known limits" (fictitious data only; DB deleted after the course). · **task:** TASK-009 · **status:** open

### RVW-1813 [LOW] — Prod CSP omits `base-uri` / `form-action`
- **perspective:** security-auditor · **suggestion:** extend the CSP to `… ; base-uri 'none'; form-action 'self'` (defense-in-depth). · **task:** — · **status:** open

### RVW-1814 [LOW] — State files contradict (status.yaml vs backlog/plan) for sprint 7
- **perspective:** devil-advocate · **finding:** `current_phase: LC01` while LC02 activities ran; `activity_history` lists only collect/assess/plan; `task_status_snapshot` shows planned while backlog shows review; the `health` block is the sprint-6 snapshot (84/84, not 86/86); `plan.yaml.updated` stale. · **suggestion:** bring the three files into agreement at the sprint close. · **task:** — · **status:** open

### RVW-1815 [LOW] — TASK-025's "recorded so it can be re-run" is only half true
- **perspective:** devil-advocate · **finding:** `deploy.json` leaves `server.name/ipv4`, `coolify.url`, `domain.base` empty and `phases_completed` all empty; re-running depends on the (untracked) `.env`. · **suggestion:** populate via `record-server`/`record-coolify`. · **task:** TASK-025 · **status:** open

### RVW-1816 [LOW] — The README omits the Node ≥ 22.13 prerequisite
- **perspective:** devil-advocate · **finding:** the server imports `node:sqlite` (built-in only since Node 22.13); the README states no version. · **suggestion:** state the required Node version (or add `.nvmrc`). · **task:** TASK-009 · **status:** open

### RVW-1817 [LOW] — A stale, untracked demo deck
- **perspective:** devil-advocate · **finding:** `docs/presentation.html` still shows v0.2.0, "four sections", settle-up "still to build", deploy "to do", "`npm run dev` renders blank" — none updated for sprint 7; untracked. · **suggestion:** update + commit it, or drop it. · **task:** — · **status:** open

### RVW-1818 [LOW] — `design.md` names a DB that never existed (`billsplit.db`)
- **perspective:** devil-advocate · **suggestion:** correct the component diagram to `app.db` / `/data/miniproject.db`. · **task:** TASK-009 · **status:** open

### RVW-1819 [LOW] — "Known limits" omits the enforced caps
- **perspective:** requirements-analyst · **finding:** 50 members (REQ-005 AC2) and 5,000 expenses (REQ-001 AC5) are real boundaries a demo reader may hit. · **suggestion:** add both. · **task:** TASK-009 · **status:** open

### RVW-1820 [LOW] — TST-063 tests strings, not the pitch as a capability
- **perspective:** test-strategist · **suggestion:** anchor the pitch to the capability, or accept an acknowledged symbolic check. · **task:** TASK-009 · **status:** open

## Summary

| Severity | Count |
|---|---|
| CRITICAL | 0 |
| HIGH | 2 |
| MEDIUM | 9 |
| LOW | 9 |

- **TASK-025** → `fixing` (HIGH RVW-1801; MEDIUM RVW-1803, 1804, 1807).
- **TASK-009** → `fixing` (HIGH RVW-1802; MEDIUM RVW-1805, 1806, 1807, 1809, 1810, 1811).
- **The HIGHs are both fixable at low cost:** RVW-1801 by deploying on `v05` (which already persists) and pointing the README at it; RVW-1802 by tightening TST-063 (tie the README URL to `deploy.json`, drop `|pending`, scope the step count).

## Devil's-advocate bottom line
The sprint's documentation is good **in tone**, but two concrete operational claims are **wrong** (`npm start`, the container DB path); the **live address is asserted with no failing-capable guard** and inconsistent provenance; the **placeholder id is kept despite rejecting the persistence path the README advertises**; and **sprint-6's review trigger is permanently unmet**. The recurring class — *a claim/guard that cannot fail for its stated reason* — is present at head again, in TST-063.

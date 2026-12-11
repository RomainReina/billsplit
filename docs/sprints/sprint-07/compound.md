---
gse:
  type: compound
  sprint: 7
  branch: gse/sprint-07/integration
  status: done
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-007]
    implements: [REQ-101, REQ-009]
    decided_by: [DES-012, DEC-029]
---

# Capitalization — Sprint 7

> **Alignment report:** [alignment.md](alignment.md).

## Axe 1: Project Capitalization

### What Went Well
- **The demo is online and documented.** `https://miniproject-v05.gse.streamtex.org` — one ARM64 container, `/` 200, `/api/health` ok, `/data` persistent. The README + 5–7 min demo script complete the deliverable. **Advisor ticket #5 answered; the advisor queue is empty.**
- **The deploy built healthy first try** (the plan's #1 risk — an untested server build — did not materialise).
- **The review earned its keep in a "docs sprint".** It found **2 HIGH** (the recurring self-certification class) that the sprint's own tests never could — both fixed.
- **requirements_coverage reached 10/10** — every active REQ now has a delivered artefact.

### What Could Be Improved
- **The deploy identifier caused real churn.** The trainer's `.env` carried the **placeholder** `learnerv05`; it passed `deploy.py detect`/`preflight`/`deploy-app` (producing a healthy app) but was **rejected by `tutor data`** — so the first app had no persistent `/data`. The sprint created **two apps** and the URL changed twice. The tooling's validation gap is the root (see Axe 2).
- **The README shipped wrong operational claims** — `npm start` without `NODE_ENV=production`, and the container DB path — both caught only at review.
- **The duplicate app remains** (no per-app delete in the tool); the trainer must remove it.

### Patterns Discovered
- **The deploy runbook** (`/gse:deploy` training mode: `detect` → `subdomain` → `preflight` → `deploy-app` → `tutor data`) — reusable for every redeploy.
- **A README as a REQ** (REQ-009) with a policy test — documentation became a verifiable deliverable, not an afterthought.

### Best Practices Confirmed
- **`deploy.py` is the only safe `.env` accessor** — direct shell reads of `.env` were refused (the harness enforces it), and the tool kept the token out of the transcript.
- **The live probe** (`curl` → 200) — the one check that actually confirmed the deploy.

### Learning Notes Generated
- None (pedagogy axis disabled by user choice).

### Technical Debt (flagged)
- The **deprecated duplicate app** (`miniproject-learnerv05`) — trainer cleanup.
- The **state-on-`main` drift** (DEC-025) recurred at the docs branch.
- Carried: TASK-021 (sprint-3 MEDIUMs), the sprint-4/5/7 LOW sets, accessibility (TASK-012).

## Axe 2: Methodology Capitalization

**Observations gathered:** 5 (2 MEDIUM, 3 LOW). Themes: **3**.

### Theme 1 — The self-certification class recurred twice *(MEDIUM)*
- **Effective:** both instances were **caught and fixed** — by the `/gse:review` pass (not by any in-activity check). RVW-1802 (TST-063's live-address check accepted *any* URL or "pending"); RVW-1801 (REQ-004's restart-persistence claim asserted as met while the deployed app lacked `/data`).
- **Friction:** the class is now **7 sprints old** and still appears in each sprint's own artefacts; the project's tests never catch it, the review always does.
- **Improvement proposal:** promote the review's rule ("any Gate-tier contract or 'proven'/met claim needs a committed, reproducible falsification artefact") into the **TESTS strategy** — a test-spec checklist item, so it is caught before the review.

### Theme 2 — The deploy identifier has no early validation *(MEDIUM)*
- **Effective:** the deploy tool's phases are idempotent and recoverable; the switch to `v05` was clean.
- **Friction:** `learnerv05` (the placeholder) passes `detect`, `preflight` and `deploy-app` — producing a **healthy app with no persistent data** — and only `tutor data` rejects it. The failure is **late and silent** (the app looks fine). This cost a duplicate app and two URL changes.
- **Improvement proposal:** validate `DEPLOY_USER` in `deploy.py detect`/`preflight` against the learned `vNN` pattern (the same check `tutor data` applies), so the mismatch surfaces **before** the first app is created.

### Theme 3 — The state-on-`main` drift (recurrence) *(LOW)*
- **Effective:** caught and reconciled again (one authoritative write).
- **Friction:** the docs branch carried stale sprint-7 state; `plan.yaml.updated`, `activity_history` and `current_phase` drifted from the activities actually run (also flagged by the review, RVW-1814).
- **Improvement proposal:** the structural fix already proposed at the sprint-5/6 closes (`git.strategy` matching practice + an active hook) remains open; the recurring cost is now well-evidenced.

### Methodology section (routing)
- Observations: **5** · Themes: **3** · Route: *see the closure Gate below*.
- **Workflow ledger:** no raw sprint-7 coach observations (the coach was not invoked at sprint-7 activity closes — the fidelity gap recorded at sprint 6 persisted). The signal was captured here from the artefacts.

### Calibration falsifiability review
- **P16 pushback thresholds (3/5/8): still never fired (7 sprints)** — counters unwritten; unvalidated constants.
- **Findings density:** sprint 6 = *not measured* (waived review, DEC-029); sprint 7 = **6.7/pt** (20 findings on 3 pts) — the series now has a deliberate hole at S6.

## Axe 3: Competency Capitalization

**`pedagogy` disabled** by user choice; no proactive LEARN proposal.
- **Skills demonstrated:** the user made consequential choices under a long session (the identifier decision, the fix scope, the waived review) — deliberate, if occasionally against the tooling's own signals.
- **Competency map:** unchanged (no `/gse:learn` session).

## Integration (Axe 1 / Axe 2 / Axe 3)

_Run at `/gse:integrate` (sprint-7 close)._

### Axe 1 — Project solutions
- The **deploy runbook** recorded (compound.md, Patterns). The **duplicate-app debt** flagged for trainer cleanup. No config key added (no enforcement surface).

### Axe 2 — Methodology solutions
- **No GitHub ticket proposals — Axe 2 handoff file absent** (`export-only` chosen at COMPOUND). The 3 themes preserved in `docs/sprints/sprint-07/methodology-feedback.md`.

### Axe 3 — Competency solutions
- **No learning notes** (pedagogy disabled); competency map unchanged; no accepted LEARN proposals.

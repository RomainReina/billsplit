# BillSplit — plan (3 pts per sprint)

Build plan in the style of `docs/plan-example.md`: one section per task, with an acceptance line and a branch.
Stack: webapp-ts (React + Vite + TS, Express API, `node:sqlite`). Budget: 3 pts/sprint.
Status legend: `[done]` · `[in progress]` · `[next]` · `[todo]`. Branches follow GSE-One's pattern.
**Not listed here:** *Requirements*, *Design*, *Tests strategy*, *Review* — these are GSE-One lifecycle activities run once per sprint, not build tasks.

**Progress:** **Sprint 1 ✅ done** — delivered as **v0.1.0** on 2026-12-10 (T1–T3).
**Sprint 2 🔄 in progress** (T4–T5, accepted at **4 pts** — DEC-013). The original "core features" sprint was **split in two** at sprint-2 planning: three instructor advisor tickets added 4 pts of corrective work against a 3-pt budget — see *Plan changes* below.

## Sprint 1 — Data foundation ✅ Done (v0.1.0, 2026-12-10)

### T1 — Members API (add and list)        [done]  (1 pt)  — TASK-001
Accept: `GET /api/members` lists members; `POST /api/members` adds Alice, Bob, Carol; an empty name is refused (400).
Branch: gse/sprint-01/feat/members

### T2 — Expense tables and participants        [done]  (1 pt)  — TASK-002
Accept: a test creates an expense of 90.00 paid by Alice with participants Alice/Bob/Carol and reads it back with its 3 participants.
Branch: gse/sprint-01/feat/expense-model

### T3 — Expense validation        [done]  (1 pt)  — TASK-003
Accept: validation rejects amount <= 0, an empty description, an unknown payer and zero participants; accepts 90.00 paid by Alice shared by all 3.
Branch: gse/sprint-01/feat/validation

## Sprint 2 — Write path and balances 🔄 In progress (2026-12-10)

### T4 — Add-expense endpoint        [in progress]  (3 pts)  — TASK-004
Accept: `POST /api/expenses` stores a valid expense and returns 400 for each invalid case; a repayment (Bob pays Alice 20.00) is stored as an ordinary expense.
Also absorbs the two advisor fixes that live in the same files: the 5,000-expense cap is enforced on the write path (5,000th accepted, 5,001st refused), and a malformed JSON body returns 400 / an oversized body 413 instead of 500.
Branch: gse/sprint-02/feat/expenses-api
Note: raised from 1 pt to 3 pts — it absorbs advisor tickets #2 and #3, and the DESIGN security pass then folded four hardening clauses (fixed message per failure path, a bounded 4xx passthrough, minimal structured logging, a typed capacity sentinel) plus the REQ-006 tests into the same task.

### T5 — Net balances        [next]  (1 pt)  — TASK-005
Accept: `GET /api/balances` for 90.00 (Alice) + 15.00 (Bob), both equal split → Alice +55.00, Bob −20.00, Carol −35.00, sum 0.00.
Branch: gse/sprint-02/feat/balances

## Sprint 3 — Settle-up: decided, then built (3 pts)

### TASK-013 — Settle-up decision + document alignment        [todo]  (2 pts)
Accept: REQ-003, the sprint design, TST-007/008, TASK-006 and `intent.md` all state the same settle-up rule; the counterexample `[-8,-8,-7,+8,+15]` yields 3 payments in an acceptance example; the chosen rule's cost is bounded and checked against REQ-102.
Context: DEC-006 requires the *exact* minimum, but the carried-over design, tests, backlog and intent still describe *greedy*, and the cost of exact settle-up grows ~2ⁿ with the number of non-zero balances. The rule is re-taken as a Gate before T6 is built.
Branch: gse/sprint-03/docs/settle-up-rule
Origin: advisor ticket #1.

### T6 — Settle-up        [todo]  (1 pt)  — TASK-006
Accept: `GET /api/settle-up` for those balances → exactly 2 payments: Carol → Alice 35.00, Bob → Alice 20.00. The counterexample `[-8,-8,-7,+8,+15]` (greedy 4 payments, minimum 3) becomes an acceptance example.
Branch: gse/sprint-03/feat/settle-up
Note: 1 pt holds only if TASK-013 chooses a bounded rule (exact up to N non-zero balances, greedy fallback).

## Sprint 4 — Product (make it real) (3 pts)

### T7 — Persistence across reload and browsers        [todo]  (1 pt)  — TASK-007
Accept: add 2 expenses, restart the server and open a second browser → both expenses and the balances are still there (SQLite under `DATA_DIR`).
Branch: gse/sprint-04/feat/persistence

### T8 — UI: members, add expense, balances, settle-up        [todo]  (1 pt)  — TASK-008
Accept: a test adds an expense and sees the balances list and the settle-up payments on the page.
Branch: gse/sprint-04/feat/ui

### T9 — README and demo script        [todo]  (1 pt)  — TASK-009
Accept: the README shows the pitch, how to run the app, the live address and the known limits; a 5–7 min demo script lists the steps to show.
Branch: gse/sprint-04/docs/readme

## Sprint 5 — Stabilisation (optional, 4 pts)

Review-origin technical debt, all priority `could`:

- TASK-010 — remove the starter `items` entity and `/api/items` routes (1 pt)
- TASK-011 — harden the build: pin the base image by digest + `npm audit` in CI (1 pt)
- TASK-012 — accessibility baseline for the web UI (2 pts)

Branch pattern: `gse/sprint-05/<type>/<name>`.

---

Totals: Sprint 1 = 3 pts · Sprint 2 = 4 pts · Sprint 3 = 3 pts · Sprint 4 = 3 pts · Sprint 5 = 4 pts (17 pts planned, of which 12 pts are the original course scope).
Execution order: T1 → T2 → T3 → T4 → T5 → TASK-013 → T6 → T7 → T8 → T9 → (TASK-010…012).
Traceability: each task serves card requirements R1 (add expense) / R2 (balances) / R3 (settle-up) / R4 (persist) and `INT-001`. The advisor tickets trace to their GitHub issues: #1 → TASK-013, #2 and #3 → absorbed by TASK-004.

## Plan changes

- **2026-12-10 — sprint 2 split in two.** Three open instructor advisor tickets (`gse-advisor` label, issues #1–#3) added 4 pts of corrective work against a 3-pt budget. Sprint 2 was divided (GSE-One Hard-guardrail option *"split the sprint in two"*, recorded as DEC-008/009/010): the **write path and balances** this sprint (T4–T5, 3 pts), the **settle-up decision and its implementation** in sprint 3 (TASK-013 + T6, 3 pts).
- **Sprints shifted.** The original "Sprint 3 — Product" (T7–T9) is now **sprint 4**; the review-origin technical debt (TASK-010…012) is a proposed **sprint 5**.
- **Estimate changed.** T4 rose from 1 pt to **3 pts** (see the note under T4). Sprint 2 therefore runs **over its 3-pt policy at 4 pts** — accepted explicitly by the user and recorded as **DEC-013**, a plan/journal decision that names the guardrail and stays visible. T6 may rise above 1 pt if the re-taken settle-up decision is not bounded.

> **Note:** estimates are indicative (1 pt ≈ 1 pair-session hour). The build plan began at 9 pts over 3 sprints; with the corrective advisor work it is now ~17 pts, i.e. about 5–6 sprints at 3 pts/sprint — and sprint 2 already runs one point over policy (DEC-013). Whether the course allows the extra sprints (or the 4-pt `could` tail in sprint 5 is trimmed) is decided at sprint-4 planning, when the same ceiling will bite again.

# BillSplit — plan (3 sprints × 3 build tasks)

Build plan in the style of `docs/plan-example.md`: one section per task, with an acceptance line and a branch.
Stack: webapp-ts (React + Vite + TS, Express API, `node:sqlite`). Budget: 3 pts/sprint (9 pts total).
Status legend: `[done]` · `[next]` · `[todo]`. Branches follow GSE-One's pattern.
**Not listed here:** *Requirements*, *Design*, *Tests strategy*, *Review* — these are GSE-One lifecycle activities run once per sprint, not build tasks.

**Progress:** **Sprint 1 ✅ done** — delivered as **v0.1.0** on 2026-12-10 (T1–T3). Sprint 2 is next.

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

## Sprint 2 — Core features (the computations)  [next]

### T4 — Add-expense endpoint        [todo]  (1 pt)
Accept: `POST /api/expenses` stores a valid expense and returns 400 for each invalid case; a repayment (Bob pays Alice 20.00) is stored as an ordinary expense.
Branch: gse/sprint-02/feat/expenses-api

### T5 — Net balances        [todo]  (1 pt)
Accept: `GET /api/balances` for 90.00 (Alice) + 15.00 (Bob), both equal split → Alice +55.00, Bob −20.00, Carol −35.00, sum 0.00.
Branch: gse/sprint-02/feat/balances

### T6 — Settle-up (exact minimum)        [todo]  (1 pt)
Accept: `GET /api/settle-up` for those balances → exactly 2 payments: Carol → Alice 35.00, Bob → Alice 20.00 (exact minimum per DEC-006).
Branch: gse/sprint-02/feat/settle-up

## Sprint 3 — Product (make it real)

### T7 — Persistence across reload and browsers        [todo]  (1 pt)
Accept: add 2 expenses, restart the server and open a second browser → both expenses and the balances are still there (SQLite under `DATA_DIR`).
Branch: gse/sprint-03/feat/persistence

### T8 — UI: members, add expense, balances, settle-up        [todo]  (1 pt)
Accept: a test adds an expense and sees the balances list and the settle-up payments on the page.
Branch: gse/sprint-03/feat/ui

### T9 — README and demo script        [todo]  (1 pt)
Accept: the README shows the pitch, how to run the app, the live address and the known limits; a 5–7 min demo script lists the steps to show.
Branch: gse/sprint-03/docs/readme

---

Totals: Sprint 1 = 3 pts · Sprint 2 = 3 pts · Sprint 3 = 3 pts (9 pts).
Execution order: T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 → T9.
Traceability: each task serves card requirements R1 (add expense) / R2 (balances) / R3 (settle-up) / R4 (persist) and `INT-001`.

> **Note:** estimates are indicative (1 pt ≈ 1 pair-session hour): T2 and T8 may realistically reach 2 pts, which would push a sprint over 3 and trigger GSE-One's budget Gate (defer or accept).

# BillSplit — plan (3 pts per sprint)

Build plan in the style of `docs/plan-example.md`: one section per task, with an acceptance line and a branch.
Stack: webapp-ts (React + Vite + TS, Express API, `node:sqlite`). Budget: 3 pts/sprint.
Status legend: `[done]` · `[in progress]` · `[next]` · `[todo]`. Branches follow GSE-One's pattern.
**Not listed here:** *Requirements*, *Design*, *Tests strategy*, *Review* — these are GSE-One lifecycle activities run once per sprint, not build tasks.

**Progress:** **Sprint 1 ✅ done** — delivered as **v0.1.0** on 2026-12-10 (T1–T3).
**Sprint 2 ✅ done** — delivered as **v0.2.0** on 2026-12-10 (T4–T5, accepted at **4 pts** — DEC-013).
**Sprint 3 ✅ done** — delivered as **v0.3.0** on 2026-12-11: **the first BillSplit page** (T8 — TASK-008, 2 pts).
**Sprint 4 🔄 planned** — **the per-expense split** (TASK-022): each expense on the page shows its participants and each one's share.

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

## Sprint 2 — Write path and balances ✅ Done (v0.2.0, 2026-12-10)

### T4 — Add-expense endpoint        [done]  (3 pts)  — TASK-004
Accept: `POST /api/expenses` stores a valid expense and returns 400 for each invalid case; a repayment (Bob pays Alice 20.00) is stored as an ordinary expense. Also enforces the 5,000-expense cap on the write path (5,000th accepted, 5,001st refused), and returns 400 for malformed JSON / 413 for an oversized body (not 500).
Branch: gse/sprint-02/feat/expenses-api
Note: raised from 1 pt to 3 pts — absorbed advisor tickets #2 and #3 plus the DESIGN security hardening (fixed messages, bounded 4xx passthrough, typed capacity sentinel) and the REQ-006 tests.

### T5 — Net balances        [done]  (1 pt)  — TASK-005
Accept: `GET /api/balances` for 90.00 (Alice) + 15.00 (Bob), both equal split → Alice +55.00, Bob −20.00, Carol −35.00, sum 0.00.
Branch: gse/sprint-02/feat/balances

## Sprint 3 — The first BillSplit page ✅ Done (v0.3.0, 2026-12-11)

### T8 — UI: members, add expense, expenses list, balances        [done]  (2 pts)  — TASK-008
Accept: the page lists and adds members, adds an expense through the form, shows the expenses list, and shows the balances list; jsdom tests prove it. The settle-up display is **deferred** until TASK-006 (`GET /api/settle-up`) exists.
Branch: gse/sprint-03/feat/ui
Origin: advisor ticket #4 (github.com/RomainReina/billsplit/issues/4) — accepted into sprint 3.
Note: sized down from the original T8 (4 screens) to the 3 screens the API supports, then **raised 1 → 2 pts at DESIGN** on the REQS-closure coach advise (REQ-007's 6 criteria). An expenses list (REQ-007 AC7) was added at PRODUCE. Delivered 2026-12-11 as v0.3.0.

## Sprint 4 — The per-expense split (1 pt, 2026-12-11)

### T10 — Show each expense's participants and shares        [next]  (1 pt)  — TASK-022
Accept: each expense in the page lists its participants with **each one's share** (equal split, integer cents, largest remainder, ties by member join order); the shares sum **exactly** to the amount; a jsdom test proves it. The share is computed **server-side** (one source of truth, beside `balances.ts`).
Branch: gse/sprint-04/feat/expense-split
Origin: user request at sprint-4 planning; requirement **REQ-008** (new).
Note: extends the page (T8) with a per-participant line under each expense. The API shape for the shares is a DESIGN decision this sprint.

## Sprint 5 — Settle-up: decided, then built (3 pts)

### TASK-013 — Settle-up decision + document alignment        [todo]  (2 pts)
Accept: REQ-003, the design, TST-007/008, TASK-006 and `intent.md` all state the same settle-up rule; the counterexample `[-8,-8,-7,+8,+15]` yields 3 payments in an acceptance example; the chosen rule's cost is bounded and checked against REQ-102.
Context: DEC-006 requires the *exact* minimum, but the carried design, tests, backlog and intent still describe *greedy*, and the cost of exact settle-up grows ~2ⁿ with the number of non-zero balances. The rule is re-taken as a Gate before T6 is built.
Branch: gse/sprint-05/docs/settle-up-rule
Origin: advisor ticket #1.

### T6 — Settle-up        [todo]  (1 pt)  — TASK-006
Accept: `GET /api/settle-up` for those balances → exactly 2 payments: Carol → Alice 35.00, Bob → Alice 20.00. The counterexample `[-8,-8,-7,+8,+15]` (greedy 4 payments, minimum 3) becomes an acceptance example.
Branch: gse/sprint-05/feat/settle-up
Note: 1 pt holds only if TASK-013 chooses a bounded rule (exact up to N non-zero balances, greedy fallback).

## Sprint 6 — Persistence, README and debt (optional, ≤6 pts)

### T7 — Persistence across reload and browsers        [todo]  (1 pt)  — TASK-007
Accept: add 2 expenses, restart the server and open a second browser → both expenses and the balances are still there (SQLite under `DATA_DIR`).
Branch: gse/sprint-06/feat/persistence

### T9 — README and demo script        [todo]  (1 pt)  — TASK-009
Accept: the README shows the pitch, how to run the app, the live address and the known limits; a 5–7 min demo script lists the steps to show.
Branch: gse/sprint-06/docs/readme

Plus the debt tail (all `could`):

- TASK-010 — remove the starter `items` entity and `/api/items` routes (1 pt)
- TASK-011 — harden the build: pin the base image by digest + `npm audit` in CI (1 pt)
- TASK-012 — accessibility baseline for the web UI (2 pts)
- TASK-016 — align the member path: atomic cap + the 400 refusal contract (1 pt)
- TASK-017 — decide what happens when a member leaves the flat (1 pt)
- TASK-018 — extract `server/errors.ts` (1 pt)
- TASK-019 — coverage provider in CI + campaign Environment block (1 pt)
- TASK-020 — fix the dev-server CSP so `npm run dev` renders (1 pt)
- TASK-021 — the sprint-3 review MEDIUM set (2 pts)

Branch pattern: `gse/sprint-06/<type>/<name>`.

---

Totals: Sprint 1 = 3 pts · Sprint 2 = 4 pts · Sprint 3 = 2 pts · Sprint 4 = 1 pt · Sprint 5 = 3 pts · Sprint 6 = ≤ 6 pts (optional). The original course scope is 12 pts (T1–T9); with the corrective and debt work it is ~22 pts, i.e. about 7–8 sprints at 3 pts/sprint.
Execution order: T1 → T2 → T3 → T4 → T5 → **T8 (the page)** → **TASK-022 (the split)** → TASK-013 → T6 → T7 → T9 → (TASK-010…012, 016…021).
Traceability: each task serves card requirements R1 (add expense) / R2 (balances) / R3 (settle-up) / R4 (persist) and `INT-001`. Advisor tickets trace to their GitHub issues: #1 → TASK-013, #2 and #3 → absorbed by TASK-004 (closed), **#4 → TASK-008 (sprint 3)**.

## Plan changes

- **2026-12-10 — sprint 2 split in two.** Three open instructor advisor tickets (`gse-advisor` label, issues #1–#3) added 4 pts of corrective work against a 3-pt budget. Sprint 2 was divided (GSE-One Hard-guardrail option *"split the sprint in two"*, recorded as DEC-008/009/010): the **write path and balances** this sprint (T4–T5, 3 pts), the **settle-up decision and its implementation** in sprint 3 (TASK-013 + T6, 3 pts).
- **2026-12-10 — sprints shifted.** The original "Sprint 3 — Product" (T7–T9) is now later; the review-origin technical debt (TASK-010…012) is a proposed later sprint.
- **2026-12-10 — estimate changed.** T4 rose from 1 pt to **3 pts**. Sprint 2 therefore ran **over its 3-pt policy at 4 pts** — accepted explicitly by the user and recorded as **DEC-013**.
- **2026-12-11 — re-sequenced: the UI first (this file reconciled).** At sprint-3 planning the user narrowed sprint 3 to **TASK-008 (the UI) alone**, and **advisor ticket #4** (nicolasguelfi) confirmed the order: *"make sprint 3 the first BillSplit page, cut from TASK-008 and sized honestly — the member list, the add-expense form and the balances."* New order: **S3 = the page (T8)**; **S4 = settle-up** (TASK-013 + T6); **S5 = persistence (T7) + README (T9)**. This file had drifted — it still showed sprint 2 in progress and sprint 3 = settle-up; it is reconciled here. The dangling refresh commit `48d323d` is superseded by this rewrite.
- **Estimate note.** T8 stays at **1 pt** (the backlog estimate, kept by the user's choice); advisor ticket #4 warned that four screens in one point overruns — the 3-screen cut addresses that, and PRODUCE will confirm.
- **2026-12-11 — sprint 3 done; sprints 4/5 reshaped.** Sprint 3 delivered **v0.3.0** (T8/TASK-008, raised to **2 pts** at DESIGN and delivered as MVP). At sprint-4 planning the user chose the next two sprints: **S4 = the per-expense split** (TASK-022, 1 pt — a user request; new requirement **REQ-008**; the share computed server-side) and **S5 = settle-up** (TASK-013 + T6). Persistence (T7) and the README/demo (T9) move to **sprint 6** with the debt tail.

> **Note:** estimates are indicative (1 pt ≈ 1 pair-session hour). With the corrective advisor work and the debt tail the plan is ~21 pts, i.e. about 6–7 sprints at 3 pts/sprint; sprint 2 already ran one point over policy (DEC-013).

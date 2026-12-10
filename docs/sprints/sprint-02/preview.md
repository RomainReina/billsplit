---
gse:
  type: preview
  sprint: 2
  branch: gse/sprint-02/integration
  preview_variant: static
  scaffold_path: ""
  traces:
    derives_from: [REQ-001, REQ-006, REQ-002, DES-003, DES-004, DES-005, DEC-011, DEC-012]
    implements: [REQ-001, REQ-002, REQ-006, REQ-102]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Preview — Sprint 2

> Static preview. Sprint 2 has no UI surface — the SPA still renders the starter screen and the UI task (TASK-008) is sprint 4 — so this is an **API + data** preview derived from the sprint's approved design.

## Preview Variant

- **Variant:** static
- **Rationale:** domain is `web`, but this sprint's tasks expose no UI: TASK-004 and TASK-005 are HTTP endpoints. Step 1.5's UI/feature-walkthrough Gate is therefore skipped silently, and every preview below uses the static API method. No scaffold is warranted — a scaffold applies to UI and feature walkthroughs only, and the PRODUCE base already exists in the repository (Vite + React + Express + Vitest).
- **Scaffold path:** _(none — static)_

## UI Previews

_None this sprint — no UI-bearing TASK. The SPA is untouched until TASK-008 (sprint 4)._

## API Previews

### TASK-004 — POST /api/expenses, GET /api/expenses

```
POST /api/expenses
Headers:
  Content-Type: application/json

Request:
  { "description": "rent", "amount_cents": 9000, "payer_id": 1, "participant_ids": [1, 2, 3] }

Response (201):
  { "id": 42, "description": "rent", "amount_cents": 9000, "payer_id": 1,
    "participant_ids": [1, 2, 3], "created_at": "2026-12-10T14:02:11Z" }

Errors — DES-004: the passthrough carries the STATUS only, never the upstream message;
every body below is a fixed literal, so no client input is ever reflected back.
  - 400 { "error": "invalid JSON body" }          malformed JSON body
  - 400 { "error": "<safe message>" }             typed-validation failure (amount <= 0, amount > 1,000,000.00,
                                                  empty/over-200 description, unknown payer, zero participants)
  - 400 { "error": "<safe capacity message>" }    the 5,001st expense — atomic refusal, nothing stored (DES-005)
  - 413 { "error": "request body too large" }     body larger than the configured 100 KB limit
  - 500 { "error": "internal error" }             unexpected failure only (SQLITE_BUSY / SQLITE_FULL / FK / CHECK …)

Invariants:
  - amount_cents is a finite integer in [1, 100000000]; every participant is an existing member
  - a repayment is payer = debtor with the creditor as the sole participant
  - the expense count never exceeds MAX_EXPENSES (5,000) — counted and inserted in ONE transaction
    (BEGIN IMMEDIATE … COMMIT), so a concurrent pair cannot both pass the check
  - a capacity refusal is signalled by a typed sentinel; ONLY that maps to 400 — any other throw is a 500

GET /api/expenses
Response (200):
  [ { "id": 41, "description": "groceries", "amount_cents": 1500, "payer_id": 2,
      "participant_ids": [1, 2, 3], "created_at": "2026-12-10T13:58:04Z" }, … ]
```

### TASK-005 — GET /api/balances

```
GET /api/balances
Headers:
  (none — the API is public and unauthenticated by design, DEC-004)

Response (200) — REQ-002 AC2: 90.00 (Alice) + 15.00 (Bob), both split equally
  [ { "member_id": 1, "name": "Alice", "balance_cents":  5500 },
    { "member_id": 2, "name": "Bob",   "balance_cents": -2000 },
    { "member_id": 3, "name": "Carol", "balance_cents": -3500 } ]

Response (200) — empty store
  [ ]

Error:
  - 500 { "error": "internal error" }   unexpected failure only — a valid store has no 4xx path

Invariants:
  - the sum of balance_cents is exactly 0, by construction (DES-001: balances are derived, never stored)
  - equal split in integer cents, largest remainder, ties broken by member join order (DEC-001)
  - REQ-102 target: p95 <= 300 ms over 20 warm sequential requests on a seeded 1,000-expense dataset
```

## Architecture Previews

_Unchanged from sprint 1 — no new component, no new dependency, no new service. Two boundaries change:_

```
[React SPA (src/)] --HTTP/JSON--> [Express API (server/app.ts)]
                                        |
                                        +--> [Validation: typed + bounded]   (DES-003)
                                        |    + error handler: bounded 4xx passthrough, fixed messages,
                                        |      minimal structured logging                    (DES-004)
                                        +--> [Balances service (pure)]                        (DES-001)
                                        v
                                  [Persistence (server/db.ts)]
                                   * addExpense: count + insert in ONE transaction
                                     (BEGIN IMMEDIATE … COMMIT, busy_timeout)             (DES-005)
                                        v
                                  [SQLite: DATA_DIR/app.db]
```

## Data Previews

_Sprint 2 adds no table and no column. For reference, one stored expense and its participant rows:_

```
expenses                                    expense_participants
  id: 41                                      (expense_id: 41, member_id: 1)
  description: "groceries"                    (expense_id: 41, member_id: 2)
  amount_cents: 1500                          (expense_id: 41, member_id: 3)
  payer_id: 2
  created_at: "2026-12-10T13:58:04Z"

Relationships: members 1──* expenses (as payer) · expenses *──* members (via expense_participants)
Money: integer cents (DEC-001) · FKs enforced (PRAGMA foreign_keys = ON)
```

## Feature Walkthroughs

_None — sprint 2 changes no user-visible flow. The end-to-end flatmate walkthrough (add an expense, read balances, settle up on the page) lands with TASK-008 in sprint 4, and will carry its own PREVIEW there._

## Import Previews

_None — no external source is registered (`.gse/sources.yaml` absent) and none is imported this sprint._

## UX Notes

_Step 2.5 UX heuristic pass skipped — no UI surface in this sprint's preview artefacts (the same call sprint 1 made). No `ux-advocate` pass is applicable to request/response examples._

## Inform-tier Decisions

> Low-risk autonomous decisions made during this preview (Step 4 closure). Each was individually below the Gate threshold (P7).

- Chose **static** over scaffold-as-preview, so the preview introduces no throwaway code and stays consistent with the sprint‑1 preview method.
- Wrote the error bodies as **fixed literal messages matching DES-004** rather than generic placeholders, so the preview doubles as the contract the sprint‑2 tests will assert.
- Deliberately previewed the **5,001st-expense refusal and the 413 path**, neither of which exists on `main` today — the preview describes the intended post-sprint behaviour, which is the point of previewing before code exists.
- Skipped Step 1.5's variant Gate **silently** (only API/feature targets are gated) and Step 2.5's UX pass **with the Inform note** (no UI surface) — the two skip paths of the activity.

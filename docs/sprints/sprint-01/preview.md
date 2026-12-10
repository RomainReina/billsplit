---
gse:
  type: preview
  sprint: 1
  branch: gse/sprint-01/integration
  preview_variant: static
  scaffold_path: ""
  traces:
    derives_from: [REQ-001, REQ-005, DES-002, DES-003]
    implements: [REQ-001, REQ-005]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Preview — Sprint 1

> Sprint 1 has no user-visible UI yet (members API, data model, validation), so the
> `static` variant applies and only API / data previews are produced. UI previews
> come in a later sprint when the SPA pages are scheduled.

## Preview Variant

- **Variant:** static
- **Rationale:** no UI/feature-walkthrough target in this sprint — API and data previews only (Step 1.5 applies to UI previews).
- **Scaffold path:** (empty)

## UI Previews

_None this sprint — no UI task scheduled (TASK-008 is in sprint 3)._

## API Previews

### TASK-001 — Members API

```
GET /api/members
Response (200):
  [ { "id": 1, "name": "Alice" },
    { "id": 2, "name": "Bob"   },
    { "id": 3, "name": "Carol" } ]

POST /api/members
Headers:
  Content-Type: application/json
Request:
  { "name": "Dave" }
Response (201):
  { "id": 4, "name": "Dave" }
Errors:
  - 400 { "error": "name required" }     (empty name)
  - 400 { "error": "name too long" }     (> 60 chars)
```

### TASK-003 — Expense validation (rules used by the expense endpoint in sprint 2)

```
Field             Accept                        Refuse (400)
----------------  ----------------------------  -----------------------------
amount_cents      integer 1..100000000          0, -5, 1.5, "100", null, NaN
description       string, 1..200 chars         "" / 201 chars
payer_id          an existing member id         id not in members
participant_ids   non-empty, unique, existing  [] / duplicate / unknown id
                  ids, length <= members

Example (accept): { "description":"rent", "amount_cents":9000,
                    "payer_id":1, "participant_ids":[1,2,3] }
Example (refuse): { "description":"rent", "amount_cents":0,   "payer_id":1,
                    "participant_ids":[1,2,3] }  -> 400 { "error":"amount must be a positive integer" }
```

## Architecture Previews

_See design.md §Component Diagram — unchanged._

## Data Previews

### TASK-002 — Schema and a sample record

```
members
  id          INTEGER PRIMARY KEY
  name        TEXT NOT NULL
  created_at  TEXT (ISO 8601)

expenses
  id           INTEGER PRIMARY KEY
  description  TEXT NOT NULL
  amount_cents INTEGER NOT NULL
  payer_id     INTEGER NOT NULL  REFERENCES members(id)
  created_at   TEXT (ISO 8601)

expense_participants
  expense_id   INTEGER NOT NULL REFERENCES expenses(id)
  member_id    INTEGER NOT NULL REFERENCES members(id)
  PRIMARY KEY (expense_id, member_id)

Sample
  members : (1 Alice, 2 Bob, 3 Carol)
  expense : 90.00 paid by Alice shared by all three
            -> amount_cents 9000, payer_id 1,
               expense_participants { (1,1), (1,2), (1,3) }
  derived : Alice +6000, Bob -3000, Carol -3000   (sum 0)
```

## Feature Walkthroughs

_None this sprint — the end-to-end flow (add expense → balances → settle-up) is previewed when TASK-004..008 are scheduled._

## Import Previews

_None (no external sources registered)._

## Inform-tier Decisions

- API error body kept as `{ "error": "<message>" }` (starter convention).
- Sample data uses three flatmates (Alice/Bob/Carol) matching the card's examples.

> **UX Notes:** none — Step 2.5 UX heuristic pass skipped (no UI surface in this sprint's preview artefacts).

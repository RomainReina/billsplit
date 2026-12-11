---
id: INT-001
artefact_type: intent
title: "BillSplit — Project Intent"
sprint: 0
status: approved
created: "2026-12-10"
author: pair
traces:
  derives_from: []
---

# BillSplit — Project Intent

_Derived from the finished project card at `docs/project.md`._

## Description (verbatim user statement)

> BillSplit — a person who shares a flat adds the bills they paid, sees each flatmate's net balance, and settles up with the smallest number of transfers.

## Reformulated understanding

- One person tracks a shared flat's bills through a single web app with its own in-container backend; there are no accounts.
- Each expense records who paid and who shares it, always split equally — one share per participant.
- Net balances are derived from the expense list and always sum to zero.
- The app suggests a settle-up with the fewest transfers: the **exact minimum** when the flat is small (≤ 8 members with a non-zero balance), and a bounded greedy fallback (largest debtor pays largest creditor) beyond; the shown minimum is deterministic (DEC-023, DEC-024).
- A repayment is recorded as an ordinary expense (the debtor is the payer, the creditor is the sole participant), so no separate ledger is stored.
- Expenses persist server-side in SQLite under `DATA_DIR` (`/data`); money is computed in integer cents.

## Users

One person sharing a flat, entering expenses for themselves and 2–4 flatmates on a single device. No accounts; the expenses are one server-side, shared list.

## Boundaries (explicit out-of-scope)

- No accounts or login.
- A single container with its own in-container backend (Express + `node:sqlite`); data under `DATA_DIR` (`/data`). No external or second service.
- No accounts, so no per-user data and no real-time collaboration — the expenses are one public, shared list.
- Only one group at a time (not several separate groups).
- No currencies or exchange rates.
- No weighted or unequal shares — always one equal share per participant.
- No recurring-bill automation, receipts/photos, charts, reminders, or editing/undo history.

## Open Questions

_Optional section. Structured ambiguities auto-consumed by the **activity-entry scan** (spec P6). Each entry is scanned at the first step of `/gse:assess`, `/gse:plan`, `/gse:reqs`, or `/gse:design` based on its `resolves_in` tag._

- **OQ-001** — Rounding: do we compute in whole cents to avoid 0.01 leftovers, and where?
  - resolves_in: REQS
  - impact: behavioral
  - status: resolved
  - raised_at: INT-001
  - resolved_at: "2026-12-10"
  - resolved_in: REQS
  - answer: "All amounts are stored and computed in integer cents; rounding happens only at display. Uneven splits use largest-remainder (10.00 across 3 -> 3.34, 3.33, 3.33) so balances still sum to 0."
  - answered_by: user
  - confidence: High
  - traces: [REQ-002]

- **OQ-002** — Is the payer always among the participants, or may they pay for a subset?
  - resolves_in: REQS
  - impact: behavioral
  - status: resolved
  - raised_at: INT-001
  - resolved_at: "2026-12-10"
  - resolved_in: REQS
  - answer: "The payer is any member and need not be a participant. Participants are any non-empty subset of members; a repayment is payer=debtor with the creditor as sole participant."
  - answered_by: user
  - confidence: High
  - traces: [REQ-001]

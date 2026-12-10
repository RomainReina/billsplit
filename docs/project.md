# BillSplit — a flatmate sees who owes whom and settles in the fewest payments

BillSplit — a person who shares a flat adds the bills they paid, sees each flatmate's net balance, and settles up with the smallest number of transfers.

## User

One person who shares a flat and splits recurring costs (rent, utilities, groceries, a group dinner) with two to four flatmates. Each of them pays some bills at different times.

## Problem

After several people pay different bills, nobody trusts the "who owes whom" kept in their head; settling up turns into many small payments and an argument about who still owes what.

## Requirements

- Add an expense: the description is not empty, the amount is greater than 0, the payer is a member, and at least one participant is selected. Example: 90.00, paid by Alice, shared by all 3 → accepted; 0.00, paid by Alice → refused. A repayment uses the same form: the debtor is the payer and the creditor is the only participant. Example: Bob pays Alice 20.00 → Alice +20.00, Bob −20.00, so a debt is cleared without a separate ledger.
- See each member's net balance. Example: 90.00 paid by Alice, split equally among Alice, Bob and Carol → Alice +60.00, Bob −30.00, Carol −30.00; the three balances always add up to 0.00.
- See the shortest settle-up. Example: after the 90.00 (Alice) plus 15.00 (Bob) both split equally, net balances are Alice +55.00, Bob −20.00, Carol −35.00 → the app shows exactly 2 payments: Carol → Alice 35.00, Bob → Alice 20.00.
- Keep the members and expenses after a reload. Example: add 2 expenses, reload the page → the 2 expenses and the balances are still there.

## Out of scope

Accounts, several separate groups, currencies and exchange rates, weighted or unequal shares (the app always splits equally, one share per participant), recurring-bill automation, receipts or photos, charts, reminders, editing/undo history.

## Open questions

- Rounding: do we compute in whole cents to avoid 0.01 leftovers, and where?
- Is the payer always among the participants, or may they pay for a subset?

## Technology

React + Vite + TypeScript, built to static files, served by one container (nginx on port 80, or a small Node server on port 3000). Data stays in the browser with `localStorage`, so there is no database and nothing to set up on the server. This fits one container, ARM64, 512 MB (official `node`/`nginx` images support ARM64). Money is computed in integer cents.

## Demo

Show the problem (three people, several bills, no idea who owes what); add 90.00 paid by Alice, split equally; add 15.00 paid by Bob; show the balances +55.00 / −20.00 / −35.00 and the two-payment settle-up (Carol → Alice 35.00, Bob → Alice 20.00); reload the page and show the data is still there; show one GSE-One Gate (a refusal or a change); tell one lesson.

## Milestones

Card validated on day 4 · plan at 16:30 on day 5 · delivery at 11:30 on day 6.

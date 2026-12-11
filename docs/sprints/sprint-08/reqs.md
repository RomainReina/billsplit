---
gse:
  type: requirement
  sprint: 8
  branch: gse/sprint-07/integration
  elicitation_summary: "Carried user words (sprint 1): wants an app to record who paid each shared bill, see everyone's net balance, and settle up in as few payments as possible; data must survive a reload and be visible on another browser. Quality expectations: simple and quick to use, deterministic enough to demo. Agent reformulation (sprint 2, advisor-driven): a flatmate records an expense through the API (including a repayment as an ordinary expense); the store refuses writes past its declared cap of 5,000 expenses; the API answers with the honest status code (known input problem -> 400, oversized body -> 413, unexpected failure -> 500) so a client mistake never looks like a server crash; each member's net balance derives from the ledger and sums to exactly 0. Settle-up (REQ-003) rule is re-taken with TASK-013 in sprint 3. Sprint-3 elicitation (2026-12-11): 'I want to do the UI now' — make the first BillSplit page visible on the existing API: the member list, the add-expense form and the balances. Advisor ticket #4 agrees and scopes it to the three screens the API supports; the settle-up screen is deferred until TASK-006 exists. Quality expectation: the page must show the data the API already returns and surface the API's error messages (REQ-006) instead of failing. Sprint-4 elicitation (2026-12-11): 'can you add the details by lines?' — under each expense, show each participant and their share (the per-participant split). The user's example: 'meal: 50.00 — paid by Romain for Romain, Mom, Dad, and below, Romain 16.66, Mom 16.66, Dad 16.67, the details for each person'; the shares must follow the same exact-cent rule as the balances (corrected to 16.67/16.67/16.66), computed server-side. Quality expectation: the split must never disagree with the balances (one money rule). Sprint-5 elicitation (2026-12-11): 'can you do a concrete example?' — before choosing, the user asked to see the rules side by side. Shown: on the demo's 3 members every rule agrees (2 payments); on the counterexample [-8,-8,-7,+8,+15] the minimum is 3 while greedy is 4; and exact-always costs 2^n (8 balances = 256 tries, 50 = ~10^15, which breaks REQ-102). The user then chose 'exact up to 8 non-zero balances, greedy beyond' — a threshold that switches methods, NOT a new member cap (REQ-005's 50-member cap is unchanged). Quality expectation: the exact rule must be proven, not self-certified — the counterexample is recorded as an acceptance criterion that FAILS under greedy and PASSES under the chosen rule. Sprint-6 elicitation (2026-12-11): 'can we create a button on the page to access to it?' — add a Settle-up section with a button that reveals the payments (from GET /api/settle-up); the user chose the button-that-reveals style over an always-visible section. Also: 'I have a key' for the deploy (advisor #5) — deferred to sprint 7. Sprint-7 elicitation (2026-12-11): 'go sprint7', 'i have the correct env, i will copy past it when you tell me' — deploy BillSplit to a public address (advisor #5, training mode: the course .env holds the server address, a key, and DEPLOY_USER) and write the README + demo script. The user placed .env at the project root (git-ignored; its contents were never read into the session)."
  traces:
    derives_from: [PLN-002, PLN-003, PLN-004, PLN-005, PLN-006, PLN-007]
    decided_by: [DEC-001, DEC-002, DEC-006, DEC-009, DEC-010, DEC-018, DEC-021, DEC-023]
  status: seeded
  carried_from: 7
  created: "2026-12-10T20:02:46Z"
  updated: "2026-12-11"
---

# Requirements — Sprint 8 (carried over)

> This file was **seeded** by `/gse:compound` Step 4.5 — Sprint Consolidation from `docs/sprints/sprint-07/reqs.md`. It holds the complete current state of the project's requirements carried from sprint 7; no requirement was added, changed or retired by the seeding itself.
>
> REQ-001..099 functional · REQ-101..199 non-functional. IDs project-unique, never reused.
> Carry-over: this file holds the complete current state of the project's requirements (every REQ, active and retired). `Since` = the sprint that created a REQ (never changes); `Changed` = the last sprint that modified it.
> Sprint-2 changes (carried): **REQ-001 modified** (cap boundary, advisor ticket #2 / DEC-009; **and AC3's attribution corrected** at TASK-005) and **REQ-006 added** (API error contract, advisor ticket #3 / DEC-010); **REQ-003 lowered to `reviewed`** pending the TASK-013 re-take.
> Sprint-3 changes (carried): **REQ-007 added** (feature `ui` — the first page; advisor ticket #4 / DEC-018) and **REQ-103 added** (page browser compatibility); the settle-up display was deferred to TASK-006 *(resolved in sprint 6)*.
> **Sprint-4 changes:** **REQ-008 added** (feature `expense-split` — the per-participant split under each expense; user request / DEC-021); the money rule is shared with the balances (REQ-002 AC3). No REQ retired.
> **Sprint-5 changes:** **REQ-003 modified** — the settle-up rule re-taken as a Gate (TASK-013, advisor ticket #1 / DEC-023): the exact minimum when ≤ 8 non-zero balances, a bounded greedy fallback beyond; the RVW-211 counterexample is now an acceptance criterion (AC4) and the fallback boundary is AC5. Status restored to `approved` (the capability and its criteria now agree). **REQ-102 modified** — its metric widened to include `GET /api/settle-up`, closing the ticket's "cost not checked" gap. No REQ retired.
> **Sprint-6 changes:** **REQ-007 modified** — AC8 added (the **Settle-up section**: a button that reveals one line per payment from `GET /api/settle-up`), lifting the deferral now that TASK-006 shipped. **REQ-103 modified** — its Metric updated `four` → **`five`** sections (DEC-026 / DES-011). **REQ-004 unchanged** — no new criterion; TASK-007 *verifies* its reload/restart/concurrency criteria (the code has persisted since sprint 1). TASK-020 (the dev-CSP fix, RVW-1419) touches no REQ. No REQ retired.
> **Sprint-7 changes:** **REQ-009 added** (feature `docs` — the project is documented and demonstrable: README pitch/how-to-run/live-address/limits + a 5-7 min demo script; TASK-009). **REQ-101 unchanged** — the deploy (TASK-025) delivers its existing criteria (one ARM64 container, `/` answers 200 within 2 min); the live address becomes REQ-009 AC3. No REQ retired.

## Functional Requirements

### REQ-001 — Add an expense (with validation and repayment)

- **Feature:** add-expense
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 2 — cap boundary acceptance criterion added (5,000th accepted, 5,001st refused) — advisor ticket #2 / DEC-009; **and AC3's attribution corrected** — it read as a cash-flow statement under REQ-002's net-position convention, so a repayment appeared to raise the creditor's balance. Latent since sprint 1; surfaced by TASK-005's balances assertion (and consistent with Tricount's own definition of a balance as "how much you owe or are owed")
- **Type:** functional
- **Actor:** flatmate
- **Capability:** record a bill someone paid and who shares it; a repayment is recorded the same way
- **Rationale:** keep one trustworthy shared record so nobody relies on memory
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a valid expense (90.00, payer Alice, participants Alice/Bob/Carol), when it is submitted, then it is stored and the balances become Alice +60.00, Bob -30.00, Carol -30.00.
  2. Given amount <= 0, amount > 1,000,000.00, an empty or over-200-character description, a payer not in the member list (REQ-005), or zero participants, when it is submitted, then it is refused with 400 and nothing is stored.
  3. Given a repayment (Bob pays Alice 20.00) recorded as an expense (payer Bob, sole participant Alice), then **Bob is +20.00 and Alice is -20.00** — the repayment raises the debtor's balance and lowers the creditor's, on the same payer-credited rule as AC1. *(Corrected at TASK-005: this criterion previously read "Alice is +20.00 and Bob is -20.00", a cash-flow phrasing under REQ-002's net-position convention. Latent since sprint 1 — visible only once TASK-005 implemented the balances assertion. The code already followed the uniform rule, so no implementation changed.)*
  4. Given Alice pays 30.00 shared only by Bob and Carol, then Alice is +30.00, Bob -15.00, Carol -15.00.
  5. Given 5,000 expenses already stored, when a 5,001st expense is submitted, then it is refused with 400 and nothing is stored (the declared `MAX_EXPENSES` cap is enforced on the write path, not merely declared). 400 is the DES-003 uniform refusal for a known, client-visible failure — **OQ-003 was resolved at DESIGN: a capacity refusal stays `400`** (DES-004, DEC-011).
- **Traces:** derives_from (TASK-001, TASK-002, TASK-003, TASK-004, TASK-005) | tested_by (TST-001, TST-002, TST-003, TST-014, TST-015, TST-022, TST-025, TST-032) | supersedes (—) | superseded_by (—)

### REQ-002 — See each member's net balance

- **Feature:** balances
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** flatmate
- **Capability:** see what each member is owed or owes after all expenses
- **Rationale:** know the current state without doing arithmetic
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given 90.00 paid by Alice split equally among Alice/Bob/Carol, then Alice is +60.00, Bob -30.00, Carol -30.00.
  2. Given 90.00 (Alice) plus 15.00 (Bob), both split equally, then Alice +55.00, Bob -20.00, Carol -35.00, and the balances sum to 0.00.
  3. Given 10.00 split equally among Alice, Bob, Carol (in member join order), then the shares are Alice 3.34, Bob 3.33, Carol 3.33 (largest remainder; ties broken by member join order) and sum to 10.00.
- **Traces:** derives_from (TASK-002, TASK-005) | tested_by (TST-004, TST-005, TST-006) | supersedes (—) | superseded_by (—)

### REQ-003 — Show the fewest settle-up payments

- **Feature:** settle-up
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 5 — rule re-taken (TASK-013; advisor ticket #1 / DEC-023). The rule is now the **exact minimum when at most 8 members have a non-zero balance**, and a **bounded greedy fallback** beyond (guaranteed ≤ debtors + creditors − 1 payments). The RVW-211 counterexample (4 under greedy, 3 minimum) is now AC4 and the fallback boundary is AC5. This supersedes the contradictory sprint-2 state, where the capability said "exact" (DEC-006) while the acceptance criteria were still greedy; status restored from `reviewed` to `approved`.
- **Type:** functional
- **Actor:** flatmate
- **Capability:** see the fewest transfers that clears all balances — the **exact minimum** when at most 8 members have a non-zero balance, otherwise a fast **bounded fallback**
- **Rationale:** settle up quickly instead of many small payments
- **Priority:** Must
- **Acceptance Criteria:** *(verified at the API level this sprint — `GET /api/settle-up`; the page's Settle-up section is delivered later (REQ-007 `Deferred`), so "shows" means the flat's settle-up answer, not a screen assertion — RVW-1604.)*
  1. Given balances +55.00 / -20.00 / -35.00, then the settle-up answer is 2 payments, in the DEC-024 order: Bob -> Alice 20.00, Carol -> Alice 35.00.
  2. Given +40.00 (Alice), +10.00 (Bob), -30.00 (Carol), -20.00 (Dave), then the settle-up answer is 3 payments: Carol -> Alice 30.00, Dave -> Alice 10.00, Dave -> Bob 10.00.
  3. Given all balances 0.00, then no payment is shown.
  4. Given the RVW-211 counterexample, balances -8.00 (Alice), -8.00 (Bob), -7.00 (Carol), +8.00 (Dave), +15.00 (Erin), in member join order, then the app shows exactly **3** payments — the true minimum — e.g. Alice -> Dave 8.00, Bob -> Erin 8.00, Carol -> Erin 7.00. *(This criterion FAILS under the greedy rule, which emits 4 — Carol/Bob/Alice each paying in turn; it is the falsifiability check that the exact branch returns a minimum, not an approximation, per the sprint-4 self-certification lesson.)*
  5. Given the same counterexample, then after applying the shown payments every balance is 0.00 and every payment is creditor-ward and strictly positive (the solution is validated, not just counted).
  6. Given **more than 8** members with a non-zero balance, then the app still clears every balance via the fallback: every payment is creditor-ward and strictly positive, and the number of payments is at most (debtors + creditors - 1) — the greedy guarantee. (Failsafe only: the demo and every ordinary flat stay in AC1-AC5's exact branch.)
- **Traces:** derives_from (TASK-006) | tested_by (TST-050, TST-051, TST-052, TST-053, TST-053b, TST-054, TST-055, TST-056 — supersedes the archived TST-007/TST-008) | supersedes (—) | superseded_by (—)

### REQ-004 — Data survives a reload and is shared across browsers

- **Feature:** persistence
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** flatmate
- **Capability:** find the same expenses and balances after reloading or from another browser
- **Rationale:** the record must not depend on one open tab
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given 2 expenses added, when the page is reloaded and a second browser is opened, then both expenses and the balances are still shown.
  2. Given the server is restarted, when the app is opened again, then the data is unchanged (SQLite under `DATA_DIR`).
  3. Given two browsers submit an expense at nearly the same time, when both are accepted, then both are stored (safe append in one transaction) with no lost update; concurrent editing of the same expense is out of scope.
- **Traces:** derives_from (TASK-007) | tested_by (TST-016, TST-017, TST-024, TST-062) | supersedes (—) | superseded_by (—)

### REQ-005 — Manage the flat's members

- **Feature:** members
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** flatmate
- **Capability:** add a member and list the current members
- **Rationale:** the payer and participants must reference a known, bounded set
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the app, when a valid member name is added, then it appears in the member list.
  2. Given an empty name, a name longer than 60 characters, or a 51st member, when it is added, then it is refused with 400.
  3. Given an expense whose payer or one participant is not in the member list, when it is submitted, then it is refused with 400.
- **Traces:** derives_from (TASK-001, TASK-004) | tested_by (TST-010, TST-011, TST-012, TST-013) | supersedes (—) | superseded_by (—)

### REQ-006 — The API reports failures with an honest status code

- **Feature:** api-errors
- **Status:** approved
- **Since:** sprint 2
- **Changed:** sprint 2 — AC2 restated in exact bytes (100 KiB = 102 400) and pinned in code; the limit was previously an implicit library default (RVW-741/802)
- **Type:** functional
- **Actor:** flatmate (via the API client)
- **Capability:** receive a status code that distinguishes a client mistake from a server failure
- **Rationale:** a malformed or oversized request body currently answers 500, so a client mistake looks like a server crash — the user gets no useful message and the server log fills with false errors (advisor ticket #3 / DEC-010)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a malformed JSON request body, when it is submitted to an `/api/...` route, then the response is 400 `{error}` (never 500).
  2. Given a request body larger than the **102 400-byte (100 KiB)** configured limit (`express.json({ limit: "100kb" })`, pinned in `server/app.ts`), when it is submitted, then the response is 413 `{error}` (never 500). 102 400 bytes is accepted; 102 401 is refused — pinned by the RVW-741 boundary test.
  3. Given an unexpected internal failure, when it occurs, then the response is 500 `{"error":"internal error"}`.
  4. Given each of the above, when the response is returned, then its body carries only a safe message — no raw input echoed, no stack trace, no SQL, no file path.
- **Traces:** derives_from (TASK-004) | tested_by (TST-026, TST-027, TST-028, TST-029, TST-030, TST-031) | supersedes (—) | superseded_by (—)

### REQ-007 — The web page shows and edits the flat's data
- **Feature:** ui
- **Status:** approved
- **Since:** sprint 3
- **Changed:** sprint 3 — AC7 (the expenses list) added at PRODUCE; **sprint 6** — AC8 added (the Settle-up section: a button that reveals the payments from `GET /api/settle-up`), lifting the `Deferred` note now that TASK-006 exists
- **Type:** functional
- **Actor:** flatmate
- **Capability:** see the flat's data, add a member and add an expense from a web page, not through the API only
- **Rationale:** two sprints of server work are invisible to the person the product is for (and to the demo) while the page is still the starter screen (advisor ticket #4)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the app is open, when the page loads, then it lists the current members (REQ-005); with no members it shows an explicit empty state.
  2. Given the members screen, when a valid member name is added through the form, then the member appears in the list (REQ-005); an empty or over-60-character name is refused and the API's message is shown.
  3. Given at least one member, when a valid expense is submitted through the form (description, amount, payer, participants), then it is stored and the page shows the updated balances (REQ-001, REQ-002).
  4. Given expenses stored, when the balances are shown, then each member's net balance is displayed and their sum is 0.00 (REQ-002); with no expenses every balance is 0.00.
  5. Given the API refuses a form submission with a client-visible error (invalid amount, empty or over-200-character description, unknown payer, zero participants), when it is submitted, then the page shows the message the API returned (REQ-006) and does not crash. *(Transport-level failures — malformed or oversized bodies — are REQ-006's concern and are not reachable from the form.)*
  6. Given any user-supplied value (member name, expense description) or any API error message, when it is displayed, then it is rendered as text, never as HTML.
  7. Given expenses stored, when the page loads, then it lists the expenses (description, amount, payer and participants). *(AC7 added at PRODUCE 2026-12-11 — the user asked for an expenses list for the demo.)*
  8. Given the flat has non-zero balances, when the **Settle-up button** is clicked, then the page shows one line per payment from `GET /api/settle-up` — payer → payee with the amount (e.g. *Bob → Alice 20.00*) — in the endpoint's deterministic order (REQ-003, DEC-024); with nothing owed it shows an explicit empty state ("Nothing to settle up."); a second click refreshes; an API error is shown as the API's message and does not crash. *(AC8 added at sprint 6 — the user asked for a button on the page to reach the settle-up. The list reflects the balances at click time.)*
- **Resolved deferral:** the settle-up display was previously deferred "until TASK-006 exists" (advisor ticket #4); TASK-006 shipped in v0.5.0, so AC8 now covers it.
- **Traces:** derives_from (TASK-008, TASK-024) | tested_by (TST-033, TST-034, TST-035, TST-036, TST-037, TST-038, TST-041, TST-058, TST-059, TST-060) | supersedes (—) | superseded_by (—)

### REQ-008 — See how each expense is split among its participants
- **Feature:** expense-split
- **Status:** approved
- **Since:** sprint 4
- **Changed:** —
- **Type:** functional
- **Actor:** flatmate
- **Capability:** see, for each expense, its participants and each one's share
- **Rationale:** know who owes what for each expense without doing the arithmetic (extends REQ-007's page)
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given 50.00 paid by Alice, participants Alice/Bob/Carol **in member join order** (as seeded — the standard fixtures), when the page shows the expenses, then it lists each participant with their share: **Alice 16.67, Bob 16.67, Carol 16.66**.
  2. Given any expense, then its participants' shares sum **exactly** to the expense amount.
  3. Given an uneven split (10.00 among Alice/Bob/Carol, member join order), then the shares are Alice 3.34, Bob 3.33, Carol 3.33 (largest remainder, ties by member join order) — the **same rule** as the balances (REQ-002 AC3).
  4. Given a single-participant repayment (Bob pays Alice 20.00, payer Bob, sole participant Alice), then Alice's share is 20.00; given a payer who is not a participant (Alice pays 30.00 shared only by Bob/Carol), then the shares are Bob 15.00 and Carol 15.00 (AC2's sum invariant holds in both).
  5. Given the expenses listing, when its response is read, then each expense carries each participant's share **from the server** (an API-level test asserts the shares and that they sum exactly) — the page renders what the server returns.
- **Traces:** derives_from (TASK-022) | related_to (REQ-002, REQ-007) | tested_by (TST-042, TST-043, TST-044, TST-045, TST-046, TST-047, TST-049) | supersedes (—) | superseded_by (—)

### REQ-009 — The project is documented and demonstrable

- **Feature:** docs
- **Status:** approved
- **Since:** sprint 7
- **Changed:** —
- **Type:** functional
- **Actor:** flatmate (the presenter)
- **Capability:** understand what the app is and how to run it, from a README, and demonstrate it from a short ordered script
- **Rationale:** the project ships as a course deliverable — a reader (or the demo audience) needs the pitch, how to run it, where it lives, and what its limits are, without reading the code
- **Priority:** Should
- **Acceptance Criteria:**
  1. Given the repository root, then the **README** states the **pitch**, how to **run** the app (dev and production), the **live address** (once deployed), and the **known limits**.
  2. Given the README, then a **5-7 minute demo script** lists the ordered steps to show — members → add expense → expenses (with per-person shares) → balances → settle-up.
  3. Given the app is deployed, then the README's **live address** answers HTTP 200 and shows the page (REQ-101).
- **Traces:** derives_from (TASK-009) | tested_by (TST-063) | supersedes (—) | superseded_by (—)

## Non-Functional Requirements

### REQ-101 — Runs as one container

- **Feature:** deployment
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** non-functional
- **Category:** compatibility
- **Metric:** container count, architecture, memory
- **Target:** one container, linux/arm64, <= 512 MB; `/` answers HTTP 200 within 2 minutes
- **Measurement:** Docker build for linux/arm64 + health check on the course server
- **Priority:** Must
- **Traces:** derives_from (TASK-007) | tested_by (TST-018) | supersedes (—) | superseded_by (—)

### REQ-102 — Balances respond quickly

- **Feature:** balances
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 5 — Metric widened to include `GET /api/settle-up` (the new endpoint of REQ-003), closing advisor ticket #1's "cost of exact settle-up is not checked" gap; a TST is added at TESTS.
- **Type:** non-functional
- **Category:** performance
- **Metric:** p95 response time of `GET /api/balances`, `GET /api/expenses` (with the per-expense `shares` field, REQ-008) **and `GET /api/settle-up`** (display rounding included)
- **Target:** <= 300 ms, p95 over 20 warm sequential requests, single client, on a seeded dataset of 1,000 expenses (settle-up measured on the resulting balances)
- **Measurement:** timing test on the seeded dataset (file-backed SQLite, TST-048 for balances/expenses; TST-057 for settle-up — note that settle-up's cost driver is the number of **non-zero balances**, not the expense count, so the perf case runs on a ledger yielding a settled (≤ 8 non-zero) balance set; the fallback branch's own bound is asserted in TST-055 — RVW-1605)
- **Priority:** Should
- **Traces:** derives_from (TASK-005, TASK-022, TASK-006) | tested_by (TST-023, TST-048, TST-057) | supersedes (—) | superseded_by (—)

### REQ-103 — The page works in a current desktop browser
- **Feature:** ui
- **Status:** approved
- **Since:** sprint 3
- **Changed:** sprint 6 — Metric updated `four` → **`five`** sections (the Settle-up section, DEC-026/DES-011)
- **Type:** non-functional
- **Category:** compatibility
- **Metric:** the page renders and its **five** sections work in a current desktop browser
- **Target:** current stable Chromium and Firefox (the browsers used in the demo); no legacy-browser support
- **Measurement:** the jsdom render test for the sections plus one manual check in a browser at PREVIEW
- **Priority:** Should
- **Traces:** derives_from (TASK-008) | tested_by (TST-040) | supersedes (—) | superseded_by (—)

## Retired Requirements

_None yet._

## Traceability Matrix

| Req ID  | Feature     | Since    | Design | Tests | Status | Superseded by |
|---------|-------------|----------|--------|-------|--------|---------------|
| REQ-001 | add-expense | sprint 1 | DES-003, DES-005 | TST-001, 002, 003, 014, 015, 022, 025, 032 | approved | — |
| REQ-002 | balances    | sprint 1 | DES-001 | TST-004, 005, 006 | approved | — |
| REQ-003 | settle-up   | sprint 1 | DES-001, DES-010 | TST-050..056 (supersede TST-007, 008) | approved | — |
| REQ-004 | persistence | sprint 1 | DES-002 | TST-016, 017, 024 | approved | — |
| REQ-005 | members     | sprint 1 | DES-003 | TST-010, 011, 012, 013 | approved | — |
| REQ-006 | api-errors  | sprint 2 | DES-003, DES-004 | TST-026, 027, 028, 029, 030, 031 | approved | — |
| REQ-007 | ui          | sprint 3 | DES-006, DES-007, DES-008 | TST-033..038, 041 | approved | — |
| REQ-008 | expense-split | sprint 4 | DES-009 | TST-042..047, 049 | approved | — |
| REQ-009 | docs        | sprint 7 | DES-012 | TST-063 | approved | — |
| REQ-101 | deployment  | sprint 1 | DES-002 | TST-018 | approved | — |
| REQ-102 | balances    | sprint 1 | DES-001 | TST-023, 048, 057 | approved | — |
| REQ-103 | ui          | sprint 3 | DES-006 | TST-040 | approved | — |

## Quality Coverage Matrix

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | Partial  | REQ-102      | load/stress conditions limited to single client (MVP) |
| Security          | Partial  | —            | no accounts by design (public shared list); description rendered as text (output-encoded) so no stored XSS; accepted for MVP (DEC-004) |
| Reliability       | Yes      | REQ-001, REQ-004, REQ-006, REQ-008, REQ-101 | balances sum to 0 exactly (REQ-002 AC); **the per-expense shares sum exactly and share the balances' rule** (REQ-008 AC2/AC3 — one money rule); concurrent writes are safe appends (REQ-004 AC3); the API reports honest status codes (REQ-006); **the 5,000-expense cap is enforced atomically** (REQ-001 AC5, DES-005) — the load-bearing mitigation DEC-005 depends on |
| Usability         | Yes      | REQ-001, REQ-006, REQ-007 | the error-message wording gap is **closed** — DES-004 fixed every client-visible literal (400 / 413 / 415 / capacity / 500), each asserted by a test; REQ-007 surfaces those messages on the page |
| Maintainability   | Partial  | REQ-102      | coverage target set by the TESTS strategy |
| Accessibility     | No       | —            | deferred (MVP, single-user demo); tracked as TASK-012 (sprint 6) |
| Compatibility     | Yes      | REQ-101, REQ-103 | one container, ARM64, 512 MB; the page runs in a current desktop browser (REQ-103) |
| Scalability       | N/A      | —            | single-user demo (DEC-004); the row is named for ISO-25010 exhaustiveness |
| Availability      | N/A      | —            | best-effort demo, no uptime target (DEC-004) |

## Open Questions

_Only `status: pending` questions are carried to the next sprint. All sprint-2 questions (OQ-003, OQ-004, OQ-005) were resolved at `/gse:design` and are **not** carried here — see `docs/sprints/sprint-02/reqs.md → ## Open Questions` for the recorded answers and their consequences (DES-004/005, DEC-011/012)._

_Requirements quality pass (Step 7.5, requirements-analyst, sprint 4): RVW-1201..1210 — 0 HIGH / 5 MEDIUM / 5 LOW, **all resolved in-activity**: RVW-1201 (AC1 join order pinned + standard fixtures), RVW-1202 (AC4 split into an observable API-level criterion + OQ-007 raised), RVW-1203 (Traceability Matrix row + downstream `implements:`), RVW-1204 (`TASK-022.traces.implements: [REQ-008]`), RVW-1205 (elicitation_summary updated), RVW-1206 (header retitled), RVW-1207 (`derives_from` + PLN-004), RVW-1208 (a repayment/single-participant boundary AC), RVW-1209 (REQ-102 scope widened), RVW-1210 (`related_to (REQ-002, REQ-007)`). None deferred._

- **OQ-006** — What look and feel should the first page have, and how should the three sections be laid out?
  - resolves_in: DESIGN
  - impact: cosmetic
  - status: resolved
  - raised_at: REQ-007
  - resolved_at: "2026-12-11"
  - resolved_in: DESIGN
  - answer: "One scrollable page with three stacked sections — Members (list + add-member form), Add expense (form), Balances (list) — styled with minimal plain CSS in src/style.css; no router, no visual framework."
  - answered_by: user
  - confidence: High
  - traces: [DES-006, DEC-019]

- **OQ-007** — How are the per-expense shares exposed by the server?
  - resolves_in: DESIGN
  - impact: architectural
  - status: resolved
  - raised_at: REQ-008
  - resolved_at: "2026-12-11"
  - resolved_in: DESIGN
  - answer: "An additive `shares: [{ member_id, share_cents }]` field on `GET /api/expenses`, computed by `splitExpense()` (server-side, beside balances.ts). The POST response does not carry shares."
  - answered_by: user
  - confidence: High
  - traces: [DES-009, DEC-021]

- **OQ-008** — When several *minimum*-transfer solutions exist (the exact branch), how is the one shown chosen, so tests are deterministic?
  - resolves_in: DESIGN
  - impact: architectural
  - status: resolved
  - raised_at: REQ-003 (sprint 5)
  - resolved_at: "2026-12-11"
  - resolved_in: DESIGN
  - answer: "Among the minimum-transfer **partitions the solver enumerates** (zero-sum groups of non-zero balances, settled greedily within each), show the one whose payment list, sorted by (from_member_id, to_member_id), is lexicographically smallest, and emit the list in that order. Worked example: balances −10/−10/+10/+10 has two 2-payment solutions — Alice→Carol + Bob→Dave, and Alice→Dave + Bob→Carol — and the rule picks the first (Alice→Carol: sorted list (1,3) < (1,4)). This makes the output independent of the solver's enumeration **order**. *(Narrowed at sprint-5 FIX — RVW-1610: the original answer said "among all minimum solutions"; the shipped `exactSettle` enumerates partitions and does not generate every within-group split, so the contract is scoped to the enumerated partitions — see DEC-024's amendment and TST-053c.)*"
  - answered_by: user
  - confidence: High
  - traces: [DES-010, DEC-024, TST-053c]

_Sprint-5 requirements quality pass (Step 7.5, requirements-analyst, run **inline** — the spawned sub-agent never returned this session): RVW-1603..1606 — **0 HIGH / 2 MEDIUM / 2 LOW**, all resolved in-activity: **RVW-1603** (AC1's payment order contradicted the DEC-024 tie-break — reordered to Bob→Alice then Carol→Alice), **RVW-1604** (AC1-AC3 said "the app shows" though the page section is deferred per REQ-007 — restated as API-level, verified by `GET /api/settle-up`), **RVW-1605** (REQ-102's settle-up measurement: the cost driver is non-zero balances, not the expense count — noted), **RVW-1606** (test-strategy level note said 8 TSTs while 9 exist — corrected). The affected test was re-checked: TST-050's expected order updated to match DEC-024. No finding touched the capability or an AC's meaning, so **REQ-003's approval is re-confirmed** (this closes the carried workflow_health item: the requirement is no longer solely agent-certified)._

_Sprint-5 note: the settle-up rule was re-taken at REQS (DEC-023); OQ-008 (the deterministic tie-break) was resolved at DESIGN (DEC-024)._

---
gse:
  type: requirement
  sprint: 2
  branch: gse/sprint-02/integration
  elicitation_summary: "Carried user words (sprint 1): wants an app to record who paid each shared bill, see everyone's net balance, and settle up in as few payments as possible; data must survive a reload and be visible on another browser. Quality expectations: simple and quick to use, deterministic enough to demo. Agent reformulation (sprint 2, advisor-driven): a flatmate records an expense through the API (including a repayment as an ordinary expense); the store refuses writes past its declared cap of 5,000 expenses; the API answers with the honest status code (known input problem -> 400, oversized body -> 413, unexpected failure -> 500) so a client mistake never looks like a server crash; each member's net balance derives from the ledger and sums to exactly 0. Settle-up (REQ-003) is deliberately out of scope this sprint - its rule is re-taken with TASK-013 in sprint 3."
  traces:
    derives_from: [PLN-002]
    decided_by: [DEC-001, DEC-002, DEC-006, DEC-009, DEC-010]
  status: approved
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Requirements — Sprint 2

> REQ-001..099 functional · REQ-101..199 non-functional. IDs project-unique, never reused.
> Carry-over: this file holds the complete current state of the project's requirements (every REQ, active and retired). `Since` = the sprint that created a REQ (never changes); `Changed` = the last sprint that modified it.
> Sprint-1 review: findings RVW-101..111 resolved. Sprint-2 changes: **REQ-001 modified** (cap boundary, advisor ticket #2 / DEC-009) and **REQ-006 added** (API error contract, advisor ticket #3 / DEC-010).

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
  5. Given 5,000 expenses already stored, when a 5,001st expense is submitted, then it is refused with 400 and nothing is stored (the declared `MAX_EXPENSES` cap is enforced on the write path, not merely declared). 400 is the DES-003 uniform refusal for a known, client-visible failure — **OQ-003 was resolved at DESIGN: a capacity refusal stays `400`** (DES-004, DEC-011); the "open for DESIGN" clause this AC used to carry is withdrawn (RVW-744).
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
- **Status:** reviewed
- **Since:** sprint 1
- **Changed:** sprint 2 — rule under re-take: the capability states the *exact* minimum (DEC-006) but the acceptance criteria below are still the *greedy* examples, so they cannot verify the capability. Alignment of REQ-003, design, TST-007/008, TASK-006 and `intent.md` is scheduled as TASK-013 in sprint 3 (DEC-008). Status lowered from `approved` to `reviewed` so the file does not present a contradictory REQ as settled.
- **Type:** functional
- **Actor:** flatmate
- **Capability:** see the minimum number of transfers that clears all balances (exact; per DEC-006)
- **Rationale:** settle up quickly instead of many small payments
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given balances +55.00 / -20.00 / -35.00, then the app shows 2 payments: Carol -> Alice 35.00, Bob -> Alice 20.00.
  2. Given balances +40.00 (Alice), +10.00 (Bob), -30.00 (Carol), -20.00 (Dave), then the app shows 3 payments: Carol -> Alice 30.00, Dave -> Alice 10.00, Dave -> Bob 10.00.
  3. Given all balances 0.00, then no payment is shown.
- **Traces:** derives_from (TASK-006) | tested_by (TST-007, TST-008, TST-009) | supersedes (—) | superseded_by (—)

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
- **Traces:** derives_from (TASK-007) | tested_by (TST-016, TST-017, TST-024) | supersedes (—) | superseded_by (—)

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
- **Changed:** —
- **Type:** non-functional
- **Category:** performance
- **Metric:** p95 response time of `GET /api/balances` (display rounding included)
- **Target:** <= 300 ms, p95 over 20 warm sequential requests, single client, on a seeded dataset of 1,000 expenses
- **Measurement:** timing test on the seeded dataset
- **Priority:** Should
- **Traces:** derives_from (TASK-005) | tested_by (TST-023) | supersedes (—) | superseded_by (—)

## Retired Requirements

_None yet._

## Traceability Matrix

| Req ID  | Feature     | Since    | Design | Tests | Status | Superseded by |
|---------|-------------|----------|--------|-------|--------|---------------|
| REQ-001 | add-expense | sprint 1 | DES-003, DES-005 | TST-001, 002, 003, 014, 015, 022, 025, 032 | approved | — |
| REQ-002 | balances    | sprint 1 | DES-001 | TST-004, 005, 006 | approved | — |
| REQ-003 | settle-up   | sprint 1 | DES-001 | TST-007, 008, 009 | reviewed | — |
| REQ-004 | persistence | sprint 1 | DES-002 | TST-016, 017, 024 | approved | — |
| REQ-005 | members     | sprint 1 | DES-003 | TST-010, 011, 012, 013 | approved | — |
| REQ-006 | api-errors  | sprint 2 | DES-003, DES-004 | TST-026, 027, 028, 029, 030, 031 | approved | — |
| REQ-101 | deployment  | sprint 1 | DES-002 | TST-018 | approved | — |
| REQ-102 | balances    | sprint 1 | DES-001 | TST-023 | approved | — |

## Quality Coverage Matrix

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | Partial  | REQ-102      | load/stress conditions limited to single client (MVP) |
| Security          | Partial  | —            | no accounts by design (public shared list); description rendered as text (output-encoded) so no stored XSS; accepted for MVP (DEC-004) |
| Reliability       | Yes      | REQ-001, REQ-004, REQ-006, REQ-101 | balances sum to 0 exactly (REQ-002 AC); concurrent writes are safe appends (REQ-004 AC3); the API reports honest status codes (REQ-006); **the 5,000-expense cap is enforced atomically** (REQ-001 AC5, DES-005) — the load-bearing mitigation DEC-005 depends on (RVW-745, closing the gap left by advisor ticket #2) |
| Usability         | Yes      | REQ-001, REQ-006 | **updated at RVW-745:** the error-message wording gap is **closed** — DES-004 fixed every client-visible literal (400 / 413 / 415 / capacity / 500), each asserted by a test; this row previously still read "deferred to DESIGN" |
| Maintainability   | Partial  | REQ-102      | coverage target set by the TESTS strategy |
| Accessibility     | No       | —            | deferred (MVP, single-user demo); tracked as TASK-012 (sprint 5) |
| Compatibility     | Yes      | REQ-101      | one container, ARM64, 512 MB |
| Scalability       | N/A      | —            | single-user demo (DEC-004); the row is named for ISO-25010 exhaustiveness |
| Availability      | N/A      | —            | best-effort demo, no uptime target (DEC-004) |

## Open Questions

> Routed from the Step 7.5 requirements-analyst pass (RVW-401..411, sprint 2); all three resolved at `/gse:design` (2026-12-10). The `resolves_in` enum has no `TESTS` target, so OQ-004's test obligations were carried on `DESIGN` — the last entry gate before `/gse:tests` (flagged to the coach as methodology feedback).

- **OQ-003** — DES-003 ("uniform error contract") names only 400 for known failures and 500 for unexpected ones. Extend it with the oversized-body path (413, REQ-006 AC2) — and decide whether a bounded-cap refusal (REQ-001 AC5) stays 400 or gets a more precise 409/422/507.
  - resolves_in: DESIGN
  - impact: behavioral
  - status: resolved
  - raised_at: REQ-006 (RVW-404, RVW-408)
  - resolved_at: "2026-12-10"
  - resolved_in: DESIGN
  - answer: "Extend the contract with a third known-failure path: oversized body -> 413 {error}. A bounded-cap refusal stays 400: DES-003 deliberately distinguishes only 'known, safe, client-visible refusal' from 'unexpected failure', so a capacity refusal is a known refusal and does not warrant a third semantic branch. Recorded as DES-004."
  - answered_by: user
  - confidence: High
  - traces: [DEC-011, DES-004]

- **OQ-004** — The sprint-2 REQ additions have no test trace yet: REQ-006 (`tested_by: —`) and REQ-001 AC5 (the cap boundary) are not covered by any TST, and `test-strategy.md` neither lists REQ-006 in `implements:` nor has a Coverage Map row for it. At `/gse:tests`, add the TSTs and wire the spine (`design.md implements:`, `test-strategy.md implements:`, Coverage Map).
  - resolves_in: DESIGN
  - impact: behavioral
  - status: resolved
  - raised_at: REQ-006 (RVW-401, RVW-403, RVW-407)
  - resolved_at: "2026-12-10"
  - resolved_in: DESIGN
  - answer: "Wire the spine at DESIGN: design.md `implements:` gains REQ-006, DES-003 points at DES-004, and test-strategy.md gains REQ-006 in `implements:` plus a Coverage Map row. The TST definitions themselves (error contract 400/413/500, cap boundary) are created at `/gse:tests`, which now has an explicit obligation rather than a discoverable gap."
  - answered_by: user
  - confidence: High
  - traces: [REQ-006, DES-004]

- **OQ-005** — Is the expense cap checked atomically with the insert? REQ-004 AC3 requires two near-simultaneous appends both to succeed, while REQ-001 AC5 requires the store never to exceed 5,000 — a non-atomic count-then-insert lets both through when 4,999 are stored.
  - resolves_in: DESIGN
  - impact: behavioral
  - status: resolved
  - raised_at: REQ-001 (RVW-410)
  - resolved_at: "2026-12-10"
  - resolved_in: DESIGN
  - answer: "Enforce the cap atomically with the insert: count + insert inside one write transaction (`BEGIN IMMEDIATE` ... `COMMIT`) in `server/db.ts`. The race is not reachable today (single process, synchronous `DatabaseSync`, no `await` between the two steps), so the decision converts an accidental property into a stated one — it survives a later async API or a second writer on the same file. Recorded as DES-005."
  - answered_by: user
  - confidence: High
  - traces: [DEC-012, DES-005]

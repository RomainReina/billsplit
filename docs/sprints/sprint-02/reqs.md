---
gse:
  type: requirement
  sprint: 2
  branch: gse/sprint-01/integration
  elicitation_summary: "User (flatmate) wants an app to record who paid each shared bill, see everyone's net balance, and settle up in as few payments as possible; data must survive a reload and be visible on another browser. Quality expectations: simple and quick to use, deterministic enough to demo."
  traces:
    derives_from: [PLN-001]
    decided_by: [DEC-001, DEC-002, DEC-006]
  status: seeded
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Requirements — Sprint 1

> REQ-001..099 functional · REQ-101..199 non-functional. IDs project-unique, never reused.
> Carry-over: this file holds the complete current state of the project's requirements.
> Reviewed by the requirements-analyst at /gse:reqs (findings RVW-101..111 resolved).

## Functional Requirements

### REQ-001 — Add an expense (with validation and repayment)

- **Feature:** add-expense
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** functional
- **Actor:** flatmate
- **Capability:** record a bill someone paid and who shares it; a repayment is recorded the same way
- **Rationale:** keep one trustworthy shared record so nobody relies on memory
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a valid expense (90.00, payer Alice, participants Alice/Bob/Carol), when it is submitted, then it is stored and the balances become Alice +60.00, Bob -30.00, Carol -30.00.
  2. Given amount <= 0, amount > 1,000,000.00, an empty or over-200-character description, a payer not in the member list (REQ-005), or zero participants, when it is submitted, then it is refused with 400 and nothing is stored.
  3. Given a repayment (Bob pays Alice 20.00) recorded as an expense (payer Bob, sole participant Alice), then Alice is +20.00 and Bob is -20.00.
  4. Given Alice pays 30.00 shared only by Bob and Carol, then Alice is +30.00, Bob -15.00, Carol -15.00.
- **Traces:** derives_from (TASK-001, TASK-002, TASK-003, TASK-004, TASK-005) | tested_by (TST-001, TST-002, TST-003, TST-014, TST-015, TST-022) | supersedes (—) | superseded_by (—)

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
- **Changed:** —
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
  2. Given an empty name, when it is added, then it is refused with 400.
  3. Given an expense whose payer or one participant is not in the member list, when it is submitted, then it is refused with 400.
- **Traces:** derives_from (TASK-001, TASK-004) | tested_by (TST-010, TST-011, TST-012, TST-013) | supersedes (—) | superseded_by (—)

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
| REQ-001 | add-expense | sprint 1 | DES-003 | TST-001, 002, 003, 014, 015, 022 | approved | — |
| REQ-002 | balances    | sprint 1 | DES-001 | TST-004, 005, 006 | approved | — |
| REQ-003 | settle-up   | sprint 1 | DES-001 | TST-007, 008, 009 | approved | — |
| REQ-004 | persistence | sprint 1 | DES-002 | TST-016, 017, 024 | approved | — |
| REQ-005 | members     | sprint 1 | DES-003 | TST-010, 011, 012, 013 | approved | — |
| REQ-101 | deployment  | sprint 1 | DES-002 | TST-018 | approved | — |
| REQ-102 | balances    | sprint 1 | DES-001 | TST-023 | approved | — |

## Quality Coverage Matrix

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | Partial  | REQ-102      | load/stress conditions limited to single client (MVP) |
| Security          | Partial  | —            | no accounts by design (public shared list); description rendered as text (output-encoded) so no stored XSS; accepted for MVP |
| Reliability       | Yes      | REQ-004, REQ-101 | balances sum to 0 exactly (REQ-002 AC); concurrent writes are safe appends (REQ-004 AC3) |
| Usability         | Partial  | REQ-001      | error-message wording deferred to DESIGN |
| Maintainability   | Partial  | REQ-102      | coverage target set by the TESTS strategy |
| Accessibility     | No       | —            | deferred (MVP, single-user demo) |
| Compatibility     | Yes      | REQ-101      | one container, ARM64, 512 MB |

## Open Questions

_None pending._

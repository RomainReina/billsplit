# Decision Journal

<!-- Target: .gse/decisions.md — authoritative format per .opencode/templates/decisions.md -->

### DEC-001 — Amounts in integer cents; largest-remainder splits

- **Sprint:** 1
- **Type:** behavioral
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:reqs
- **Branch:** gse/sprint-01/integration
- **Decision:** Store and compute all amounts in integer cents; uneven equal splits use largest-remainder with ties broken by member join order; balances always sum to 0.
- **Context:** OQ-001 left the rounding rule open; it shapes REQ-002 and the money data model.
- **Options considered:** cents + largest-remainder · cents + payer absorbs leftover · round each share (allow 0.01 imbalance)
- **Chosen:** cents + largest-remainder
- **Rationale:** deterministic and testable; balances sum exactly to zero, which the demo asserts.
- **Reversibility:** Medium cost
- **Traces:**
  - derives_from: [OQ-001]
  - impacts: [REQ-002]
- **Status:** accepted
- **Decided by:** user

### DEC-002 — The payer may differ from the participants

- **Sprint:** 1
- **Type:** behavioral
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:reqs
- **Branch:** gse/sprint-01/integration
- **Decision:** The payer is any member and need not be a participant; participants are any non-empty subset of members; a repayment is recorded as payer = debtor with the creditor as the sole participant.
- **Context:** OQ-002 left this open; it shapes REQ-001 and the expense model.
- **Options considered:** any member + any subset · payer must be a participant
- **Chosen:** any member + any subset
- **Rationale:** matches the card's repayment example (Bob pays Alice 20.00) and keeps the model general.
- **Reversibility:** Medium cost
- **Traces:**
  - derives_from: [OQ-002]
  - impacts: [REQ-001, TASK-002]
- **Status:** accepted
- **Decided by:** user

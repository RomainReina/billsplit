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
- **Excluded alternative:** round each share to the nearest cent (allow a 0.01 imbalance) — excluded because balances would then not sum to exactly 0, breaking REQ-002's invariant.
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

### DEC-003 — Balances are derived from the expense ledger

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** Net balances are derived from the expense list on read; no stored balance is kept.
- **Context:** REQ-002/REQ-003 need each member's balance and a settle-up; a stored balance can drift from the ledger.
- **Options considered:** derive on read · store a running balance per member
- **Chosen:** derive on read
- **Excluded alternative:** store a running balance per member — excluded because mutable derived state can drift from the ledger and would need repair logic.
- **Rationale:** single source of truth; the "sum to 0.00" invariant holds by construction; simplest to test.
- **Consequence horizon:**
  - **Now:** balances recomputed on each `GET /api/balances` (cheap at this scale).
  - **3 months:** if the ledger grows large, a cached view can be added without changing the model.
  - **1 year:** still correct; recomputation is the reference for any future cache.
- **Reversibility:** Medium cost
- **Review trigger:** if `GET /api/balances` exceeds the REQ-102 target.
- **Traces:**
  - derives_from: [REQ-002, REQ-003]
  - impacts: [DES-001, TASK-005, TASK-006]
- **Status:** accepted
- **Decided by:** user

### DEC-004 — Public, unauthenticated access accepted for an ephemeral demo

- **Sprint:** 1
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** The app stays public and unauthenticated (no accounts); the residual read/write exposure is accepted for a short-lived course demo, with obligations.
- **Context:** HIGH finding H1 of the design-time security pass. No accounts by design; the course deploy cannot pass environment variables/secrets.
- **Options considered:** edge gate · shared application token · accept with documented obligations
- **Chosen:** accept with documented obligations
- **Excluded alternative:** shared API token — excluded because the course deploy (`/gse-deploy`) cannot pass environment variables or secrets to the app.
- **Rationale:** matches the card's scope (no accounts) and the deploy constraints; a demo does not justify an auth layer.
- **Consequence horizon:**
  - **Now:** anyone with the URL can read and write the shared ledger.
  - **3 months:** the app and its data are deleted at the end of the course.
  - **1 year:** not applicable.
- **Reversibility:** Medium cost
- **Review trigger:** before any longer-lived or non-demo use.
- **Traces:**
  - derives_from: [REQ-004, REQ-101]
  - impacts: [DES-002]
- **Status:** accepted
- **Decided by:** user

### DEC-005 — Per-IP rate limiting deferred; bounded row caps instead

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** No per-IP rate limiting in sprint 1; rely on bounded row caps (≤ 50 members, ≤ 5,000 expenses), participant-array bounds, and the 100 KB request-body limit.
- **Context:** HIGH finding H2 — an unauthenticated client could grow the store unbounded (disk fill) and amplify recompute cost (REQ-102).
- **Options considered:** add `express-rate-limit` now · defer with bounded caps
- **Chosen:** defer with bounded caps
- **Excluded alternative:** add `express-rate-limit` now — excluded to stay within the 3-point sprint budget; the bounded row caps cover the from unbounded-growth vector (but see RVW-210: the caps must be enforced, which they now are).
- **Rationale:** keeps sprint 1 within its 3-point budget; the caps remove the unbounded-growth vector; the demo is short-lived.
- **Consequence horizon:**
  - **Now:** bulk writes remain possible, but bounded by the caps.
  - **3 months:** the app is gone.
  - **1 year:** not applicable.
- **Reversibility:** Low cost
- **Review trigger:** before any longer-lived deployment.
- **Traces:**
  - derives_from: [REQ-101, REQ-102]
  - impacts: [DES-001, DES-002]
- **Status:** accepted
- **Decided by:** user

### DEC-006 — REQ-003 requires an exact minimum-transfer settle-up

- **Sprint:** 1
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:fix
- **Branch:** gse/sprint-01/integration
- **Decision:** Settle-up must return the minimum number of transfers (exact), not a greedy approximation; REQ-003 is updated accordingly.
- **Context:** RVW-211 — the card promises "fewest payments" but REQ-003 specified a greedy heuristic that is provably not minimal (verified counterexample: `[-8,-8,-7,+8,+15]` → greedy 4, minimum 3).
- **Options considered:** greedy (simple, non-minimal) · exact minimum (the group is tiny, so cheap)
- **Chosen:** exact minimum
- **Excluded alternative:** greedy — excluded because it can emit more transfers than necessary, contradicting the card's promise.
- **Rationale:** with ≤ 50 members, an exact computation is affordable and keeps the promise honest.
- **Reversibility:** Low cost
- **Review trigger:** if the member cap is ever raised enough to make exact settle-up expensive.
- **Traces:**
  - derives_from: [RVW-211]
  - impacts: [REQ-003, TASK-006]
- **Status:** accepted
- **Decided by:** agent

### DEC-007 — E2E test level deferred for sprint 1

- **Sprint:** 1
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:deliver
- **Branch:** gse/sprint-01/integration
- **Decision:** The declared E2E level (TST-018, TST-024) is deferred for sprint 1; delivery proceeds with unit/integration/policy coverage.
- **Context:** Guardrail 2 — the strategy declares an E2E level with no TCP campaign covering it. No Docker daemon is available in this environment, and TST-018's subject (the running container) does not exist until TASK-007 / `/gse:deploy`.
- **Options considered:** run the E2E level now (blocked) · defer the level (chosen)
- **Chosen:** defer with an Inform note in `test-strategy.md`
- **Excluded alternative:** run the E2E level now — excluded because Docker is unavailable here and the deployed container the test asserts on does not exist yet.
- **Rationale:** E2E is meaningfully runnable only once the deploy task exists; deferring keeps the sprint honest.
- **Reversibility:** Low cost
- **Review trigger:** when TASK-007/`/gse:deploy` lands (sprint 3).
- **Traces:**
  - derives_from: [RVW-218]
  - impacts: [TST-018, TST-024]
- **Status:** accepted
- **Decided by:** user

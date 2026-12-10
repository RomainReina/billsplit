---
gse:
  type: review
  sprint: 2
  branch: gse/sprint-02/integration
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [PLN-002]
    implements: [REQ-001, REQ-006]
    decided_by: [DEC-011, DEC-012, DEC-014]
---

# Review — Sprint 2

> Opened by the TESTS activity's **TST-SPEC** pass (spec §6.5). The `/gse:review` activity will append its own perspectives to this file. Sprint 1's findings (RVW-101..111, RVW-201..209, RVW-210..236) live in `docs/sprints/sprint-01/review.md`.

## TST-SPEC pass — 2026-12-10 · perspective: test-strategist

**Scope:** the TST- specifications in `docs/sprints/sprint-02/test-strategy.md`, focused on TST-025..TST-031.
**Result:** 10 findings — **1 HIGH, 6 MEDIUM, 3 LOW**. All resolved in-activity; the HIGH no longer blocks `/gse:produce`.

### RVW-601 [HIGH] — TST-029 asserted an absence no black-box request can produce

- **Source:** `test-strategy.md` TST-029 (§as written); `design.md` DES-004 range guard.
- **Evidence:** the Given ("an error carrying an out-of-range or 5xx status") is unreachable through the public API — `body-parser` sets only 4xx statuses, the API's own refusal is the typed `CapacityError` (400), and a genuine unexpected throw carries no `status`. A supertest version would evaluate its assertion against an error that never enters the branch under test: a vacuous pass, leaving DES-004's fail-open guard (RVW-501/502) unprotected.
- **Resolution:** re-levelled to **unit**; the seam is named (**DEC-014** — `server/app.ts` exports the error-handler middleware). TST-029 now invokes the handler directly with a fabricated `status: 503` + `ZZLEAK` sentinel and with a string/out-of-range status, asserting the canonical 500 and that the sentinel appears nowhere.

### RVW-602 [MEDIUM] — TST-030 had the same unreachable Given, and overlapped TST-028

- **Source:** `test-strategy.md` TST-030; `design.md` DES-005 typed sentinel.
- **Evidence:** through the public API, `SQLITE_BUSY` (needs a second writer past `busy_timeout`), `SQLITE_FULL` (needs a full disk) and FK/CHECK violations (prevented upstream by DES-003 validation) are all unreachable. Its only added value over TST-028 is the *discrimination* assertion — generic throw → 500, typed sentinel → 400 — which is exactly the part needing injection.
- **Resolution:** re-levelled to **unit** with `vi.mock` of the persistence module (DEC-014); kept as the sentinel-vs-generic discriminator, explicitly distinct from TST-028.

### RVW-603 [MEDIUM] — TST-025 tested only half the cap boundary

- **Source:** `test-strategy.md` TST-025; `backlog.yaml` TASK-004 / TASK-014 acceptance criteria.
- **Evidence:** only "5,000 stored → the 5,001st is refused" was asserted. A bound written off-by-one (`count >= MAX_EXPENSES` instead of `> MAX_EXPENSES`) would reject the 5,000th expense and TST-025 would still pass.
- **Resolution:** TST-025 now asserts **both ends** — at 4,999 the 5,000th is accepted (`201`, count → 5,000), and at 5,000 the 5,001st is refused (`400`, count stays 5,000). The off-by-one implementation now fails the test.

### RVW-604 [MEDIUM] — TST-026's AC4 clause named no canary; AC4 unasserted on the 413 path

- **Source:** `test-strategy.md` TST-026/027; `reqs.md` REQ-006 AC4.
- **Evidence:** the primary assertion (exactly `400 {"error":"invalid JSON body"}`) does falsify both realistic bad implementations — a lazy 500 fails, and a passthrough echoing `body-parser`'s message fails because that message embeds a fragment of the offending input. The weak part was the add-on "contains none of the submitted bytes": no canary was named, so it was trivially satisfiable, and a re-encoded echo (JSON- or HTML-escaped) would have slipped through. TST-027 asserted nothing about AC4.
- **Resolution:** both tests now embed the canary `ZZCANARY9f3` and assert the whole response body contains neither it nor a re-encoded form, alongside the fixed-literal assertion; TST-027 states explicitly that the fixed literal is what satisfies AC4 on the 413 path.

### RVW-605 [MEDIUM] — backward trace links were not wired

- **Source:** `reqs.md` REQ-001 / REQ-006 `tested_by`, Traceability Matrix; `design.md` `tested_by`.
- **Evidence:** the forward link existed (strategy `implements:`, Coverage Map) but `REQ-006.tested_by` was still `—`, its matrix cell still read "pending", and REQ-001's `tested_by` had not been extended after the AC5 edit. A DELIVER guardrail reading `REQ-006.tested_by` for `must`-REQ coverage would have seen an empty list.
- **Resolution:** `REQ-006 → tested_by (TST-026..031)`; `REQ-001 → tested_by (… , TST-025)`; the matrix rows for REQ-001 and REQ-006 updated; `design.md → tested_by (TST-025..031)` filled.

### RVW-606 [MEDIUM] — three tests declared `integration` but required fault injection

- **Source:** `test-strategy.md` TST-028/029/030; the pyramid plan (Unit 50 / Integration 30).
- **Evidence:** all three need a seam, so they are handler- or persistence-level tests; TST-028 did not even name *how* the failure is forced, making it irreproducible from the spec alone.
- **Resolution:** TST-028/029/030/031 moved to the **Unit Tests** section and re-levelled to `unit`; the two genuinely black-box tests (TST-026 malformed body, TST-027 oversized body — both via supertest) stay `integration`; TST-028's forcing mechanism is now stated ("call the exported handler directly").

### RVW-607 [MEDIUM] — DES-004's logging clause had no verification test

- **Source:** `design.md` DES-004 (minimal structured logging) vs `test-strategy.md`.
- **Evidence:** DES-004 has three hardening clauses; the strategy verified two and not the logging one — the M6 / log-growth vector (RVW-503), where `body-parser` attaches the raw body to the error and a handler that logs the error object writes up to 100 KB of attacker content per request.
- **Resolution:** **TST-031** added — asserts the logged record carries only `{timestamp, method, path, status, errorName}` and that the canary appears nowhere in it.

### RVW-608 [LOW] — TST-029/030 over-claimed an acceptance criterion

- **Evidence:** `**Validates:** REQ-006 (AC3)` — but AC3 says only "an unexpected internal failure → 500". The range guard and the typed sentinel are DES-004/DES-005 hardening, not acceptance criteria.
- **Resolution:** both now read `**Validates:** DES-004 (range guard) — contributes to REQ-006 (AC3)` / `DES-005 (typed sentinel) — contributes to REQ-006 (AC3)`.

### RVW-609 [LOW] — stale heading and incomplete `decided_by`

- **Evidence:** the H1 read "Test Definitions — Sprint 1" in a `sprint: 2` file; `decided_by` omitted DEC-009/DEC-010, the advisor tickets that produced TST-025 and TST-026..030.
- **Resolution:** retitled to "Test Definitions — Sprint 2"; `decided_by: [DEC-001, DEC-003, DEC-009, DEC-010, DEC-011, DEC-012, DEC-014]`.

### RVW-610 [LOW] — carried TST-007/008 assert greedy while REQ-003 states the exact minimum

- **Evidence:** `test-strategy.md` TST-007/008 assert the greedy walk as validating REQ-003, whose capability (status `reviewed`) states the *exact* minimum per DEC-006.
- **Resolution:** out of sprint-2 scope (TASK-006 is still in the pool; TASK-013/DEC-008 own the realignment) — left **visible** rather than latent, with a pointer in the strategy's Notes stating that TASK-013 realigns REQ-003, the design, TST-007/008 and TASK-006 together.

## Confirmations (checks that passed)

- **No tautological specs** among TST-025..028 — each names observable conditions.
- **Given/When/Then ↔ AC correspondence** exact for TST-025 (AC5), TST-026 (AC1), TST-027 (AC2), TST-028 (AC3).
- **`must`-REQ coverage materialised** — every active `must` REQ (001..006, 101) has ≥ 1 TST.
- **No TST validates a retired REQ** — none retired.
- **Boundary/error coverage** otherwise present (TST-002/013/022); the only gap was the 5,000th-acceptance half (RVW-603).
- **Deferred E2E level** (DEC-007) and the **deferred settle-up realignment** (RVW-610) are both disclosed as Inform-tier, not silent.

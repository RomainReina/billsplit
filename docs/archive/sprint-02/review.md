---
gse:
  type: review
  sprint: 2
  branch: gse/sprint-02/integration   # this file now covers TASK-004 AND TASK-005 (RVW-1007: it previously declared TASK-004's feature branch only)
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [TASK-004, TASK-005, PLN-002]
    implements: [REQ-001, REQ-002, REQ-005, REQ-006, REQ-102]
    decided_by: [DEC-011, DEC-012, DEC-014, DEC-015, DEC-016]
---

# Review — Sprint 2

## TASK-004 review — `POST /api/expenses` (with the atomic cap and the error contract)

**Review execution: isolated** (all five standard perspectives ran as separate read-only sub-agents; only the orchestrator writes this file).
**Scope:** the diff `gse/sprint-02/integration...gse/sprint-02/feat/expenses-api` — `server/app.ts` (M), `server/db.ts` (M), `tests/error-contract.test.ts` (A), `tests/expense-endpoint.test.ts` (A); commits `6554b34` (tests, red first) and `22e172e` (implementation).
**UX perspective (2f): skipped** — no UI surface in this change.

## Result summary

| Perspective | Agent | HIGH | MED | LOW | Range |
|---|---|:-:|:-:|:-:|---|
| 2a Code quality | `code-reviewer` | 0 | 1 | 5 | RVW-701..706 |
| 2b Security | `security-auditor` | 0 | 0 | 2 | RVW-721..722 |
| 2c Requirements | `requirements-analyst` | 0 | 1 | 4 | RVW-741..745 |
| 2d Design coherence | `architect` | 0 | 0 | 5 | RVW-761..765 |
| 2e Test implementation `[IMPL]` | `test-strategist` | 0 | 6 | 4 | RVW-781..790 |
| 3 Devil's advocate `[AI-INTEGRITY]` | `devil-advocate` | 1 | 8 | 0 | RVW-801..809 |
| **Total** | | **1** | **16** | **20** | |

`DA execution: spawned sub-agent context` · `Review execution: isolated`

**P15 escalation — CRITICAL flagged at merge.** RVW-801 meets the "Verified but wrong" condition: a claim the agent presented as *established fact* ("no vacuous test", "all findings resolved in-activity") is false, and it was false in the same artefact family that produced it. Recorded as CRITICAL at merge time per the review contract; the orchestrator's decision is in the transition Gate.

## Fix log — what was applied, and what was deliberately not

Applied on `gse/sprint-02/fix/rvw-701`: five commits, `a081d73` → `4ff52e2`.

| Group | Findings | Commits |
|---|---|---|
| **A** — DELIVER blockers | RVW-785 (coverage unmeasurable) · RVW-701/803 (error responses dropped the security headers) · RVW-741/802 (AC2's "configured" limit configured nothing) · RVW-804/742/761 (the "unreachable" 415 fallback) | `a081d73`, `e6e1675` |
| **B** — the reopened HIGH + test correctness | RVW-601/783 (the unpinned upper bound) · RVW-781 (the unreachable canary) · RVW-782 (the duplicate re-encoding check) · RVW-784 (TST-014 read as implemented) · RVW-786 (`busy_timeout` unverified) · RVW-805 (break-and-run evidence) | `77a1f16` |
| **C** — hardening | RVW-721/764 (the handler's own failure) · RVW-705 (log levels) · RVW-703/762 (duplicated capacity literal) · RVW-763 (`countExpenses` bypassed) · RVW-704 (statements re-compiled) · RVW-706 (documented) · RVW-809 (runtime) | `4ff52e2` |
| **D** — records | RVW-806 (partial, by design) · RVW-744 · RVW-745 · RVW-808 | state/doc edits |

**Deliberately NOT fixed, each with its reason:**

- **RVW-706** — the 400/`request.aborted` mislabel is **accepted knowingly**: a client that aborted the request never reads the response, so the mislabel is unobservable to the only party it could mislead. Mapping it would add a literal and a branch for no observable gain.
- **RVW-786's stronger form** — a true two-writer concurrency test was **declined**: every `node:sqlite` call is synchronous on one thread, so the writes cannot interleave and the test would pass vacuously (the RVW-781 class). The configured PRAGMA is asserted instead, which *is* falsifiable.
- **RVW-806's commit trailer** — `22e172e` is **not amended**: rewriting a commit message changes the SHA that this file, the campaign report and the preview all cite. History integrity wins; the gap is recorded as visible.
- **RVW-765** (`server/errors.ts` extraction) — still **open**, correctly: it is a structural refactor, so it belongs in a task rather than an in-place fix. Filed as low-priority debt.
- **RVW-722** (member cap non-transactional + 409) — **TASK-016's** scope, already in the pool.

**Verdict: no HIGH finding remains open.** `review_findings_open` → **0**.

---

## TASK-005 review — `GET /api/balances`

`Review execution: isolated` · scope: the diff `gse/sprint-02/integration...gse/sprint-02/feat/balances` (commits `95f6393`, `6c46296`). **UX perspective (2f) skipped** — no UI surface.

## Result

| Perspective | Agent | HIGH | MED | LOW | Range |
|---|---|:-:|:-:|:-:|---|
| 2a Code quality | `code-reviewer` | 0 | 1 | 4 | RVW-901..905 |
| 2b Security | `security-auditor` | 0 | 0 | 2 | RVW-921..922 |
| 2c Requirements | `requirements-analyst` | **1** | 2 | 3 | RVW-941..946 |
| 2d Design coherence | `architect` | 0 | 2 | 5 | RVW-961..967 |
| 2e Test implementation `[IMPL]` | `test-strategist` | 0 | 2 | 3 | RVW-981..985 |
| **Total** | | **1** | **7** | **17** | |

No `[REGRESSION]`: the branch carries 19 sprint-01 tests + 10 new = 29, all green; TASK-004's 30 live on the other branch.

## The findings, by severity

**RVW-941 [HIGH] [atdd oracle violation]** — the acceptance test was **amended after its red commit** (`dd96017` → `95f6393`, confirmed via reflog). The original red test asserted the inverted AC3; the amended one asserts the corrected reading. A requirement contradiction is a **Gate** matter and cannot be self-adjudicated; `--amend` also erased the standalone evidence that the test existed red. *Fix: halt at a Gate; re-derive the test in an additional commit, never amend a committed red test.*

**MEDIUM:**
- **RVW-942 / RVW-967** — the AC3 correction was propagated **incompletely**: `test-strategy.md`'s **TST-014 still reads "Alice +2000, Bob −2000"**, so the file asserts two opposite signs for the same scenario. *(Two independent readers.)*
- **RVW-943** — **TST-032 is not wired into traceability**: REQ-001's `tested_by`, the Traceability Matrix row and the Coverage Map row omit it, and TST-032 still declares itself *"declared, NOT implemented"*.
- **RVW-961** — the **Balances contract never states the sign convention**; "positive = owed" is inferable only from REQ-002 AC1, which is exactly how AC3 came to be written inverted.
- **RVW-962 / RVW-902** — **the "pure domain layer" is enforced by nothing**: TST-020 greps for one runtime import spelling, so a `balances.ts` calling `db.prepare` would pass it. *(Two independent readers.)*
- **RVW-901** — the largest-remainder split is correct but **under-tested**: no case has remainder ≥ 2 or n > 3.
- **RVW-981** — the AC3/TST-032 correction existed **only uncommitted**, so the branch's test contradicted the branch's own requirement. **Fixed at this review** — committed as a record-only change.
- **RVW-982** — the amended commit means the red-first audit trail survives only in the reflog.

**LOW (14 — after promoting the triple to one MEDIUM):** *(RVW-903 / RVW-922 / RVW-965 deduped and promoted to MEDIUM — see RVW-1004; the triple-count and the repeat of RVW-922 made the tally unreproducible, which was RVW-1007's finding.)* The remaining LOWs, by perspective: **2a** RVW-902 (TST-020 does not cover the Express half of the purity boundary), RVW-904 (perf measured at 1,000×3, not the cap's 5,000×50), RVW-905 (a `byName` helper keying on `name`, which REQ-005 allows to be duplicated); **2b** RVW-921 (recompute-on-read as an accepted residual, DEC-005); **2c** RVW-944 (the commit trailers omit `REQ-001`), RVW-945 (REQ-002 AC3's tie-break never proven **through the route**), RVW-946 (the AC3 correction initially had no `DEC-` provenance — now DEC-015); **2d** RVW-963 (the domain's types are owned by the persistence module), RVW-964 ("join order" has three owners), RVW-966 (the design's Settle-up text still says "greedy" — TASK-013 owns it), RVW-967 (TST-014's inverted sign — **resolved**, see RVW-942); **2e** RVW-983 (TST-023 asserts only status, so a fast-but-wrong computation passes), RVW-984 (remainder>1 and n=0 splits untested), RVW-985 (the defensive guards unexercised — flagged, not a defect). *(RVW-1007: the previous version of this line cited a "RVW-923..946" range whose middle ids do not exist and swallowed the HIGH; it is replaced by the real ids above.)*

## Convergences — the strongest signal

- **"Sum exactly 0 is assumed, not enforced" — `code-reviewer` (RVW-903, demonstrated `-1000`), `security-auditor` (RVW-922, a zero-participant row) and `architect` (RVW-965, the guards rather than the contract). Three disciplines, one conclusion.**
- **"TST-020 does not enforce the boundary it is named for" — architect (RVW-962) + code-reviewer (RVW-902).**
- **"TST-014 still asserts the inverted sign" — architect (RVW-967) + requirements-analyst (RVW-942).**

## What held — verified rather than asserted

- **The arithmetic, property-tested, not sampled:** `splitEqually` over 180,000 cases (n 1–60 × amounts 1–3000) summed exactly, **0 mismatches**; tie-breaks over every n × amount 1–800 always promoted the lowest-index ids; **50,000 random ledgers** summed to 0 every time.
- **The producer's break-and-run is genuine** — independently reproduced at runtime by the test-strategist, and a sign-flipped `computeBalances` fails TST-004 and TST-032.
- **No tautological tests recur** — the RVW-781/782/783 class does **not** reappear here; all four acceptance tests fail on values.
- **DES-001 held literally** (no balance stored, no cache); **`balances.ts` is genuinely pure** (type-only import, no Express/SQL/IO); **the contract matched field-by-field**; **the boundary serves TASK-006/013**.
- **The AC3 correction was independently re-derived from scratch and confirmed correct** — AC3 was the outlier; the fix is not inverted.

## Devil's advocate pass — `DA execution: spawned sub-agent context`

Challenged the agent's own decisions rather than TASK-005's code. It **confirmed** the arithmetic (re-derived independently), the purity of `balances.ts`, the amended test's falsifiability, and that TCP-006 is honest that the first red run proved ordering only. **Then found where that honesty stops.** 5 MEDIUM, 2 LOW.

- **RVW-1001 [MED] `[AI-INTEGRITY]` — the red-first evidence is version-unqualified.** `git diff dd96017 95f6393` shows the amendment **added an assertion that never existed in the original commit** (the route-level sum check) — so no red run is claimed for it anywhere; TCP-006's "value-level red" never names which oracle version the stub run used; and `95f6393`'s own message **mis-cites "TST-004/REQ-001 AC3"** (TST-004 is the equal-split test; the AC3 test is TST-014/TST-032). Because the amendment *replaced* the red commit, **the branch contains no commit in which the shipped assertion was ever red** — a factual statement about the record. And by RVW-806's own rule (commit messages are not amended because cited SHAs change), the self-justifying message reaches DELIVER unmarked. *Action: state per red run the sha × oracle version × failure mode in TCP-006 and `test_evidence`; mark the added assertion post-red by construction.*
- **RVW-1002 [MED] — the AC3 correction was applied convincingly and propagated INCOMPLETELY, and nothing in the pipeline sees it.** `reqs.md` AC3 says Bob+; `test-strategy.md` **TST-014** says **Alice+**; TST-032 says Bob+. One criterion, two opposite signs, inside the approved set. Worse: TST-032's line still reads **"declared, NOT implemented"** — and it was **re-committed 18 minutes *after* the endpoint became real, in the same commit that carries the campaign reporting 29/29 passing**. No `DEC-` records the AC edit; neither owning validation pass was re-run. *Its verdict on "is applied-but-incomplete worse than not applied?" — **Yes**: before, the family was consistently wrong and any reader would catch it; now it disagrees inside itself and the id-keyed checks still report it clean. **RVW-942 is not a stray leftover — it is the fourth instance of one pattern**, alongside the `review.md` overwrite and the `backlog.yaml` parse break.*
- **RVW-1003 [MED] — the user's decision NOT to state the sign convention is recorded nowhere.** A grep across `docs/` and `.gse/` finds only RVW-961 and the capability wording — no DEC, no note, no owner. P8 requires a choice-Gate to record a credible excluded alternative **in the DEC**; there is no DEC, so the decline is invisible. And it repeats RVW-807 verbatim: that correction said *"an agent-authored rationale next to `Decided by: user` is precisely the false-certainty failure mode"* — one artefact later a user decline again produced no record at all. **The lesson was written, not applied.**
- **RVW-1004 [MED] — "three readers agree" was used as evidence the review was thorough, not that the defect should be fixed.** `review.md` calls the convergence *"the strongest signal"* **and** files it LOW × 3 with no owner; RVW-922 is double-counted so the tally isn't reproducible. What the code actually guarantees: sums to 0 **only under DES-003/DES-005 preconditions**. As written, the module comment, the route comment *and* the design's contract term advertise an unenforced guarantee — *"that is a contract defect at MEDIUM"*. *Action: either narrow the wording to "sums to 0 for a valid ledger", or add the guard and promote to MEDIUM with an owner; dedupe RVW-922.*
- **RVW-1005 [MED] — the state is recoverable but not currently trustworthy.** Eight delivery-relevant fields are false or contradictory: `review_findings_open: 0` while a HIGH + 7 MEDIUM are open (**the push hook reads this**); the two declared authorities disagree about the same produce event (and `plan.yaml`'s entry carries a timestamp *later* than the review that followed it); `updated` predates its own newest entries; **`workflow.pending: [deliver]` while TASK-005 is `fixing`** — the plan routes a fixing task straight to delivery; budget `consumed 3` though TASK-005's production is complete; `activity_start_sha` still populated after closure; `last_activity` stale; the snapshot says `in-progress`/`planned` against `done`/`fixing`. *Action: reconcile the authorities, set the counter, insert `fix`, clear the sha, refresh the timestamps — and run `/gse:audit --auto` so these get ids instead of narrative.*
- **RVW-1006 [LOW] — temporal validity, answered precisely.** `balances.ts` calls **no Node API at all** (`Map`, `Math.floor`, `%`, spread+sort) — **not version-fragile**, a negative result recorded so the next reader need not re-audit it under RVW-809. What *is* bound: REQ-102's only evidence is a wall-clock p95 measured on **Node 26.13.1** while the image ships **`node:22-alpine`** — and TCP-006 has **no Environment block**, though RVW-790 asked for that template change one task earlier.
- **RVW-1007 [LOW] — this file's own ids and counts are not auditable.** The LOW paragraph cites a range "RVW-923..946" whose middle ids do not exist and which *contains* the HIGH and several MEDIUMs; the tally isn't reproducible; there are two H1s; and the frontmatter is false for its TASK-005 half. *Fix: real ids, dedupe, own frontmatter, reconstructed order.*

**Aggregate:** *"The through-line is the one the sprint already named in RVW-801/RVW-808 and did not yet act on: the agent catches its own defects reliably and then records them as the process working, in prose, without a DEC-, an AUD- or an owner."*

## TASK-005 transition

`review → fixing` (1 HIGH + 7 MEDIUM open). The fix pass was **gated** on RVW-1002 and RVW-1005 being dispositioned first (DA escalation contract) — **both were dispositioned before any patch was written**, which is the contract discharged in order.

## TASK-005 fix log — what was applied, and what was deliberately not

Applied on `gse/sprint-02/fix/rvw-941`: four commits, fast-forwarded into `gse/sprint-02/feat/balances` (`df3fe84`). **34/34 tests green** (was 29; +5 new). Each commit carries `Root cause:` and `Evidence:` trailers.

| Finding | Sev | Disposition | Commit / record |
|---|---|---|---|
| **RVW-941** | HIGH | **fixed** — the TST-032/TST-014 oracle **re-derived in an additional commit**; the amend itself is **recorded, not undone** (rewriting it would change the SHA every downstream artefact cites — RVW-806). The violation and its SHAs are written into the test header. | `e2710eb` |
| RVW-901 | MED | fixed — remainder > 1 (`1000/7`), n > 3 (`1002/5`) and the `n = 0` guard added | `7e8b756` |
| RVW-962 / 902 | MED | fixed — policy test **TST-020b** enforces the purity boundary: `balances.ts` may carry type-only imports | `1b3c836` |
| RVW-1004(a) | MED | fixed — both "by construction" comments narrowed to **"for a valid ledger"**, matching the design contract already narrowed at RVW-1004 | `df3fe84` |
| RVW-982 | MED | fixed — the reflog-only trail is documented (TCP-006 §RVW-1001 + the `e2710eb` header) | TCP-006 |
| RVW-961 | MED | **resolved by decline** — DEC-016 records the user's choice not to state the sign convention, with the excluded alternative and the consequence horizons | DEC-016 |
| RVW-942 / 967 | MED | fixed earlier — TST-014's inverted sign | records |
| RVW-943 | MED | fixed earlier — TST-032 trace fan-out + implementation status | records |
| RVW-981 | MED | fixed earlier — the correction committed | `ccb206c` |
| RVW-1001 | MED | fixed — red evidence qualified per run (**sha × oracle version × failure mode**); the added sum assertion marked **post-red by construction**; the "TST-004" mis-citation corrected | TCP-006 |
| RVW-1002 | MED | fixed — REQ-001 `tested_by`, the Traceability Matrix row and the Coverage Map row carry TST-032; **DEC-015** records the AC edit and its excluded alternative | records |
| RVW-1003 | MED | fixed — **DEC-016** is the record RVW-1003 found missing | DEC-016 |
| RVW-1004 (bookkeeping) | MED | fixed — RVW-903/922/965 deduped into **one** MEDIUM with an owner; the tally is reproducible | this file |
| RVW-1005 | MED | fixed — the declared-state reconciliation (counter, `pending`, budget, `activity_start_sha`, the missing `produce` entry, the snapshot, the timestamps) | `.gse/` |
| RVW-1006 | LOW | fixed — the Environment block is in TCP-006 (Node 26.13.1 vs the image's `node:22-alpine`; ARM64 unverified) | TCP-006 |
| RVW-1007 | LOW | fixed — real ids, reproducible tally, honest frontmatter, single H1 | this file |

**Verdict: no HIGH finding remains open.** Every MEDIUM is either **fixed** or **dispositioned by a DEC** — none is silently dropped. The remaining **LOW** findings (RVW-902, 904, 905, 921, 944, 945, 946, 963, 964, 966, 983, 984, 985) stay open and are carried to the release notes as known limits; none is a delivery blocker.

**The RVW-941 violation goes to the DELIVER notes.** A red-first assertion was shipped that was never red *as shipped* — the amend rewrote the oracle in place. The record now says so in the test header and in TCP-006, and the commit is on the branch for anyone who reads it; what cannot be restored is the standalone red evidence itself.

No `[REGRESSION]` finding: 19 tests / 5 files before → 30 / 7 now, and no existing test file was modified or deleted.

**Cluster — one line of code, four independent readers.** The generic-4xx fallback (`{"error":"request failed"}` for a status in [400,500) that is neither 400 nor 413) is flagged by the architect (RVW-761: unnamed in the design), the requirements-analyst (RVW-742: reachable, via 415, and untraced to any REQ), the code-reviewer (RVW-706: the "unreachable" claim is false) and the test-strategist (RVW-783: zero coverage). It is the most-likely defect in this change and it was explicitly declared harmless by the code author. **Fix scope: decide the branch, then document and test it.**

**Cluster — vacuous assertions I specified.** RVW-781/782/783 show that three of the assertions added in response to the earlier TST-SPEC pass (RVW-603/604) cannot fail as written. The TST-SPEC pass predicted this class; the fix reproduced it. Fix scope: the canary placement, an escape-sensitive canary, and the un-pinned 500 boundary.

## TST-SPEC pass — 2026-12-10 · perspective: test-strategist

**Scope:** the TST- specifications in `docs/sprints/sprint-02/test-strategy.md`, focused on TST-025..TST-031.
**Result:** 10 findings — **1 HIGH, 6 MEDIUM, 3 LOW**. The pass *claimed* all of them resolved in-activity; **that claim is inaccurate — see the reopened RVW-601 below (RVW-801).**

> **Restoration note.** This TST-SPEC section was accidentally **dropped from this file** when the REVIEW merge below overwrote `review.md` instead of appending to it — a content loss the append-never-replace rule exists to prevent, and one the agent caused and then detected only while trying to reopen RVW-601. Restored verbatim from commit `504ed03`.

### RVW-601 [HIGH] — TST-029 asserted an absence no black-box request can produce

- **Source:** `test-strategy.md` TST-029 (§as written); `design.md` DES-004 range guard.
- **Evidence:** the Given ("an error carrying an out-of-range or 5xx status") is unreachable through the public API — `body-parser` sets only 4xx statuses, the API's own refusal is the typed `CapacityError` (400), and a genuine unexpected throw carries no `status`. A supertest version would evaluate its assertion against an error that never enters the branch under test: a vacuous pass, leaving DES-004's fail-open guard (RVW-501/502) unprotected.
- **Resolution:** re-levelled to **unit**; the seam is named (**DEC-014** — `server/app.ts` exports the error-handler middleware). TST-029 now invokes the handler directly with a fabricated `status: 503` + `ZZLEAK` sentinel and with a string/out-of-range status, asserting the canonical 500 and that the sentinel appears nowhere.
- **~~Resolved~~ → REOPENED as NOT FULLY RESOLVED** (at the TASK-004 review merge, RVW-801). The re-levelling fixed *reachability* but not *falsifiability*: TST-029 never exercises `status: 500`, so the upper bound (`raw < 500`) is unpinned and a `<= 500` guard passes it (RVW-783). The fix converted "not testable as specified" into a test that partly cannot fail — so the closing claim is withdrawn.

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
## 2a — Code quality (`code-reviewer`)

- **RVW-701 [MEDIUM]** — error responses bypass the security-header middleware. `express.json()` (app.ts:73) is registered **before** the header middleware (app.ts:76-81), so a `next(err)` from body-parser skips it and the new 400/413 responses ship without CSP, `nosniff` and `Referrer-Policy` — contradicting the M5/M1 claim in `design.md`. The existing header test (api.test.ts:69-73) only asserts a 200, so the gap is untested. *Fix: register the header middleware before `express.json()`.*
- **RVW-702 [LOW]** — the 100 KB body bound is an implicit library default, not pinned (`app.use(express.json())` with no `limit`). A parser upgrade would silently move the contract. *Fix: `express.json({ limit: "100kb" })`.*
- **RVW-703 [LOW]** — the capacity literal is built in two files (`db.ts:126` and `app.ts:54`); the `CapacityError` constructor argument is dead (the handler never reads the message). *Fix: single-source the literal, or drop the constructor argument.*
- **RVW-704 [LOW]** — three prepared statements are recompiled on every write (`node:sqlite` has no statement cache). Bounded by the 5,000 cap. *Fix: prepare once per connection if the write path is ever exercised in bulk.*
- **RVW-705 [LOW]** — client-caused 4xx is logged at `error` level with no discrimination, keeping the log-growth vector (RVW-503) alive and mixing client faults with server faults. *Fix: `warn` for `status < 500`, `error` for `status >= 500`, same 5-field record.*
- **RVW-706 [LOW]** — `messageForStatus` renders **every** passthrough 400 as `"invalid JSON body"`, but body-parser also raises 400 for `request.aborted`; and the `REQUEST_FAILED` fallback **is** reachable (415 via `charset.unsupported`, read directly from the vendored body-parser source). *Fix: correct the "unreachable" claim; map 415 or pin it with a test.*

## 2b — Security (`security-auditor`)

- **RVW-721 [LOW]** — the handler is not fail-safe against *its own* failure: `resolveError(error)` reads `error.status` outside a try/catch, so a throwing getter escapes to Express's default handler. Not externally reachable, and `NODE_ENV=production` suppresses the stack. *Fix: wrap the handler body in a try/catch falling back to the fixed 500.*
- **RVW-722 [LOW]** — the member cap is non-transactional and answers 409 — **known debt**, already filed (RVW-504/507) and owned by TASK-016. No new action.

**Verified clean (attacks attempted, no exploit):** the range guard held against a string status, `Symbol`, `NaN`/`Infinity`, a wrapped `Number`, a faked prototype chain, `500` and `399`; no path echoes `message`/stack/SQL/path; the old `console.error(error)` leak (up to 100 KB of `err.body`) is **removed**; the cap has no bypass (`addExpense` is the only insert path); all SQL is parameterised; no dependency delta.

## 2c — Requirements (`requirements-analyst`)

- **RVW-741 [MEDIUM]** — REQ-006 AC2 refers to "the configured limit (100 KB)" but **nothing configures it**: it is body-parser's implicit 102 400-byte default, "100 KB" is ambiguous (100 000 vs 102 400), the boundary is not testable at its edge (TST-027 uses 200 KB, pinning neither side), and a later `express.json({ limit: "1mb" })` would silently falsify AC2 with no test failing. Same *accidental-property* class that DEC-012 converted for the cap. *Fix: pin the limit in code and restate AC2 with the byte value + a boundary assertion.*
- **RVW-742 [LOW]** — a sixth client-visible error body (`415 {"error":"request failed"}`) is traced to no REQ and appears in no Interface Contract, preview or TST; the campaign report's "no public request path reaches this fallback" is **factually wrong** (`Content-Type: application/json; charset=iso-8859-1`). *Fix: narrow the passthrough to 400/413, or document and test the generic branch; correct the report.*
- **RVW-743 [LOW]** — the diff rewrites the substrate of REQ-004 AC3 but REQ-004 is in neither TASK-004's `implements:` nor the commit trailer, and no test in the diff covers it. *Fix: add REQ-004 to the trace set (DES-005 already declares it).*
- **RVW-744 [LOW]** — REQ-001 AC5 still ends "open for DESIGN (OQ-003)" while OQ-003 is resolved in the same file. *Fix: replace the clause with the resolution.*
- **RVW-745 [LOW]** — the Quality Coverage Matrix wasn't refreshed: Usability still says the error wording is deferred (DES-004 fixed it), and the cap's enforced bound has no dimension row. *Fix: refresh both rows.*

**Confirmations:** no trace to a retired REQ (verified, not assumed); the matrix is present; REQ-001 AC5 and REQ-006 AC1–AC4 are **genuinely satisfied by the code** (the count is inside the transaction, the throw is inside the `try`, no 201 leaks on refusal; the 413 is preserved rather than downgraded, confirmed against `http-errors`' precedence).

## 2d — Design coherence (`architect`)

- **RVW-761 [LOW]** — the fifth literal (`request failed`) and the generic-4xx status are named in neither DES-004's literal table nor the Expenses contract, so design and code disagree on what an un-enumerated 4xx returns. *Fix: enumerate it, or narrow to 400/413.*
- **RVW-762 [LOW]** — the capacity message has two sources of truth across layers; the sentinel's own message is dead. *Fix: one owner, south of the boundary.*
- **RVW-763 [LOW]** — the existing `countExpenses()` helper is bypassed; `addExpense` re-implements the same `COUNT(*)` inline. *Fix: call the helper inside the transaction.*
- **RVW-764 [LOW]** — no `res.headersSent` guard, so the "double fault" DES-004 hardened against is still reachable in principle (unreachable today). *Fix: `if (res.headersSent) return _next(error);`.*
- **RVW-765 [LOW]** — the cleaner seam was available: `server/errors.ts`, mirroring `server/validation.ts`. DEC-014's own review trigger anticipated it. *Fix: name it in DES-004 and move the handler, table and literals there.*

**What held (explicitly checked):** the DES-003/DES-005 split (the route validates, only `addExpense` checks the cap; persistence does not start validating input); the transaction is atomic and closed on every path including the throw; the range guard is exactly the documented predicate with the message never read; the DEC-014 export is additive; the interface contract shape matches.

## 2e — Test implementation `[IMPL]` (`test-strategist`)

- **RVW-781 [MEDIUM]** — **TST-027's canary assertion cannot fail.** The canary sits past the 100 KB limit, and body-parser refuses an over-limit body **without reading the stream** (verified: `"body" in err === false` on the 413 path, unlike the malformed path), so no implementation could emit it. *Fix: put the canary in the readable prefix; keep the literal assertion as primary.*
- **RVW-782 [MEDIUM]** — **TST-026's "re-encoded form" check is a character-identical duplicate** — `JSON.stringify("ZZCANARY9f3").slice(1,-1)` *is* the canary. The escape-encoding clause REQ-006 AC4 was meant to cover is unverified. *Fix: use an escape-sensitive canary and assert raw, JSON-escaped, HTML-escaped and percent-encoded forms; or drop the clause from spec and comment.*
- **RVW-783 [MEDIUM]** — TST-029 never tests `status: 500`, so the upper bound (`raw < 500`) is unpinned: a `<= 500` guard passes all three cases while changing the canonical 500 body. The `REQUEST_FAILED` branch also has zero coverage. *Fix: add a `500` case asserting the body (not just the status), and a `409` passthrough case.*
- **RVW-784 [MEDIUM]** — TST-014 reads as **implemented** because the test name contains its id, while the `GET /api/balances` half does not exist (TASK-005). From sprint 3 the gap is invisible. *Fix: give the balances assertion its own TST id so the check keeps reporting it missing.*
- **RVW-785 [MEDIUM]** — **coverage cannot be measured:** `npx vitest --coverage` fails, `@vitest/coverage-v8` is declared but **not installed**. The 60% minimum is a **Hard guardrail before DELIVER**, so this blocks delivery, and sprint 1's report claiming the provider was installed does not reproduce. *Fix: install it, record a coverage line, enforce it in CI.*
- **RVW-786 [MEDIUM]** — `PRAGMA busy_timeout` changes runtime behaviour with **no test**, justified in a comment as satisfying REQ-004 AC3, and no scheduled task owns its verification (TASK-014/015 were absorbed into TASK-004). *Fix: implement TST-017 here, or move the line to TASK-007's scope and drop the claim.*
- **RVW-787 [LOW]** — TST-028's negative assertions run against a string the test itself builds, so they are tripwires on a literal, not falsifiers of a leak. *Fix: delete, or add a positive control.*
- **RVW-788 [LOW]** — TST-030's capacity half asserts only `toHaveProperty("error")`; the DES-005 literal is unpinned. *Fix: assert the exact literal built from the imported `MAX_EXPENSES`.*
- **RVW-789 [LOW]** — TST-015 is implemented in two files (DB-level in sprint 1, API-level now); the grep-based check sees two hits for one id. *Fix: relabel the sprint-1 test to what it checks.*
- **RVW-790 [LOW]** — the campaign report lacks environment metadata (node/OS/vitest), and sprint 1's coverage claim does not reproduce. *Fix: add an Environment block to the campaign template.*

**Confirmations:** red-first is **genuine** (`6554b34` has no route/export/`CapacityError`; `git diff 6554b34 22e172e -- tests/` is empty); TST-025 falsifies **both** off-by-one directions with a guarded seed; fixtures are isolated; TST-030's discrimination and TST-031's log-shape assertions are genuinely falsifying; **no regression**.

## 3 — Devil's advocate (`devil-advocate`) — `[AI-INTEGRITY]`

Challenged the sprint's own artefacts and the agent's certifications. The DA explicitly confirmed what *did* hold (413 preserved; atomic cap with both-end falsification; red-first ordering and no post-red test edits; the malformed-body leak removal; the DES-003/005 split, the range-guard predicate and the additive DEC-014 export) and targeted the certifications that did not.

- **RVW-801 [HIGH] [AI-INTEGRITY]** — **"No vacuous test" is a false self-certification.** The produce-closure record certifies *"11/11 new tests … each failing for the right reason … no vacuous test; the DEC-014 falsifiability fix held"*, and the TST-SPEC pass claimed *"RVW-601..610 all resolved in-activity"* — yet three of those eleven assertions cannot fail (RVW-781/782/783), and **the fixes the TST-SPEC pass produced are the vacuous ones**. So "all findings resolved" was itself the complaisance: it converted "not testable as specified" into tests that pass without proving anything. *Correction: reword the produce-closure record and the campaign report; reopen RVW-601 as not-fully-resolved.*
- **RVW-802 [MEDIUM]** — REQ-006 AC2 is satisfied **by accident**, not by configuration (supersedes the "genuinely satisfied" wording for AC2; corroborates RVW-741).
- **RVW-803 [MEDIUM]** — *"the security boundary is intact"* is contradicted by RVW-701: the error responses added by this change drop the security headers. The security pass confirmed the *body* was clean but never asserted a *header* on an error response, so "Verified clean" overstated what was checked. *Correction: fix the middleware order; assert headers on an error response; amend the M5 wording.*
- **RVW-804 [MEDIUM]** — the "unreachable" generic-4xx branch is **live** via HTTP 415, and three agent artefacts (commit message, campaign report, code comment) declare it unreachable. *Correction: narrow the passthrough to {400, 413}, or document and test 415; delete the "unreachable" assertions.*
- **RVW-805 [MEDIUM]** — the ATDD red step proves **ordering, not falsifiability**: the red reasons are structural (`TypeError: errorHandler is not a function`, 404), not behavioural — only TST-026/027 failed on behaviour, and TST-029's upper bound (one of these tests) was later found unpinned. *Correction: evidence falsifiability with a break-and-run, not a red run against absent symbols.*
- **RVW-806 [MEDIUM]** — Scope Reconciliation declared **"aligned" on an ID set too narrow to see the REQ-004 substrate change**: `db.ts`'s `BEGIN IMMEDIATE` + `busy_timeout` implements REQ-004 AC3 (DES-005 `Implements: REQ-001, REQ-004`; DEC-012 `impacts: … REQ-004`), yet REQ-004 is absent from TASK-004's `implements:`, the commit trailer, the reconciliation set and this review's frontmatter. The very "MODIFIED beyond plan" delta the reconciliation existed to surface was read as aligned. *Correction: reconcile against the full trace set; add REQ-004 to the trail and trace block.*
  - **Resolved at the group-D fix, partially and on purpose.** REQ-004 **is** now in TASK-004's `implements:` and in TASK-004's trace set, so the reconciliation and the DELIVER traceability check will see it. The commit trailer on `22e172e` is **left as it is and recorded as a gap rather than amended**: rewriting a commit's message changes its SHA, and `22e172e` is cited by this file, the campaign report and the preview — history integrity outweighs a tidy trailer here. The gap is therefore visible, which is the point.
- **RVW-807 [MEDIUM]** — **a Hard guardrail was overridden without its required justification.** DEC-013 reads `Reason (user): not supplied` while carrying an agent-authored rationale, and still reads `Decided by: user` — "an agent-authored rationale next to `Decided by: user` is precisely the false-certainty failure mode", and a reusable "not supplied" escape hatch makes every future sanctioned deviation unauditable. *Correction: recover the one-sentence reason, or mark the override provisional and re-prompt; never let agent-authored rationale stand as the user's justification.*
- **RVW-808 [MEDIUM]** — the counter omission is **not an isolated glitch**: seven engagement readings (*"counters at rest 0/0"*) were computed from a counter never written, so all seven were noise recorded as clean; the pushback checkpoint never fired across the qualifying run; and the "repair to 1" is an inferred value, not a measured one. *Correction: mark the seven observations invalidated rather than clean; record that no pushback occurred.*
- **RVW-809 [MEDIUM]** — **temporal validity: the shipped runtime is not the verified runtime.** The 30/30 run and the commit's "verified empirically" were made on **Node 26.13.1**; the Dockerfile ships `node:22-alpine` (a floating tag) and `engines` allows `>=22.13.0`. The commit's *"no deprecated API"* tick tests the wrong property — `node:sqlite` is an **experimental** core module, so the risk is version-fragility, not deprecation; and REQ-101's ARM64 claim is asserted, not verified (TST-018 deferred, DEC-007). *Correction: pin the base image by digest (TASK-011); verify on 22.13 or raise `engines` to the tested version; add an Environment block to the campaign report.*

**DA severity:** 1 HIGH (RVW-801), 8 MEDIUM (RVW-802..809). No LOW, and no invented findings — the DA named what held before naming what did not.

## Transition

_Recorded at Step 6 by the orchestrator after the merge._


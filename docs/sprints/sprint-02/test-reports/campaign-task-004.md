---
gse:
  id: TCP-005
  type: test-campaign
  title: "TASK-004 — add-expense endpoint: the cap boundary and the API error contract"
  sprint: 2
  status: done
  created: "2026-12-10"
  author: agent
  traces:
    derives_from: [TASK-004]
    implements: [REQ-001, REQ-005, REQ-006, DES-003, DES-004, DES-005]
    decided_by: [DEC-011, DEC-012, DEC-014]
---

# Test Campaign TCP-005 — TASK-004

## Command and scope

`npm run test:run` (vitest) in the TASK-004 worktree `.worktrees/sprint-02-feat-expenses-api`,
branch `gse/sprint-02/feat/expenses-api`, at commit `22e172e`.

## Result

```
 Test Files  7 passed (7)
      Tests  30 passed (30)
```

`npm run typecheck` (both tsconfigs) clean. No failing or skipped tests.

## ATDD red step (recorded evidence — RESTATED at `/gse:review`)

> **Restated (RVW-801 / RVW-805) — this records ORDERING, not falsifiability.** The original text claimed the tests failed *"each for the right reason"* and concluded *"no vacuous test"*. Both were false. The red reasons are **structural** — `TypeError: errorHandler is not a function` (the DEC-014 export did not exist), 404 (the route did not exist) — which is necessary but not sufficient: `assert False` also "fails for the right reason" by that standard; only TST-026/027 failed on *behaviour*. And **three of the eleven assertions cannot fail at all** (RVW-781/782/783). Falsifiability would need a break-and-run. **RVW-601 is reopened as not fully resolved.**

All 11 newly written tests were committed **failing first** (`6554b34`):

| Tests | Failure before the code |
|---|---|
| TST-028, TST-029, TST-031 | `TypeError: errorHandler is not a function` — the DEC-014 export did not exist |
| TST-030 | 404 — no route; and without the typed sentinel both halves would answer 500 |
| TST-013, TST-014, TST-015 (API form), TST-022, TST-025 | `expected 404 to be 201/400` — no `/api/expenses` route |
| TST-026, TST-027 | `expected 500 to be 400/413` — **the RVW-213 defect itself** |

Direct physical proof of the leak RVW-213 recorded: the failing run's stderr showed
`body-parser`'s parse error carrying `body: '{"description":"ZZCANARY9f3"'`, which the old
`console.error(error)` logic wrote verbatim to the log. The canary is what makes that visible.

No test was weakened, and none was edited after the test commit (`git diff --quiet 6554b34 -- tests/` clean
before the code commit).

## Coverage

| Level | Tests |
|---|---|
| Integration (new) | TST-026 (malformed body → 400, no canary echoed), TST-027 (oversized → 413), TST-025 (cap boundary, **both** ends), TST-013 / TST-014 / TST-015-API / TST-022 (REQ-001/REQ-005 HTTP scenarios) |
| Unit (new, DEC-014 seam) | TST-028 (canonical 500), TST-029 (bounded range guard), TST-030 (capacity sentinel vs generic throw), TST-031 (the log carries no request body) |
| Carried, still green | TST-001, TST-002, TST-010, TST-011, TST-012, TST-015 (DB layer), TST-019, TST-020, TST-021 |

## Notes and limitations

- **TST-014 is implemented at the storage level only.** Its second half (`GET /api/balances` → Alice +2000 /
  Bob −2000) **cannot** pass until TASK-005 exists; the test carries a comment naming TASK-005. The
  balances assertion lands with that task.
- **Assumptions not pinned by a REQ/DES** (also in the code commit message): the fallback passthrough
  literal `request failed`; the capacity message literal `"expense limit of 5000 reached"` (mirrors the
  member path's wording); `PRAGMA busy_timeout` set at connection open rather than per transaction; WAL
  deliberately left off (its `-wal`/`-shm` side files would not inherit the `chmod 0600` the design gives
  the DB file). None is asserted verbatim by a test.
- **Out of scope, untouched:** the member cap's `409` (TASK-016 owns it) and `GET /api/balances` (TASK-005).

## Environment

_Added at the group-C fix (RVW-809): the campaign previously recorded a command, a commit and counts — and nothing that would let a reader judge whether the run represents the shipped system._

- **Node:** **v26.13.1** on this run — **not the shipped runtime**. The `Dockerfile` builds `node:22-alpine` and `package.json → engines` allows `>=22.13.0`. A green run on 26 therefore does **not** evidence Node 22, and the original commit's *"temporal validity — no deprecated API"* tick tested the wrong property: `node:sqlite` is an **experimental** core module, so the risk is version-fragility under a floating tag, not deprecation.
- **OS / arch:** linux x64. REQ-101 targets linux/**arm64** — still **unverified** (TST-018 deferred by DEC-007), so "runs on ARM64 as is" is an assertion, not a result.
- **Coverage:** 98.8% statements / 92.85% branches against the 60% minimum (measurable only after the group-A fix restored `@vitest/coverage-v8`, RVW-785).
- **Review trigger (RVW-809):** pin the Docker base image by digest (**TASK-011's scope**) and verify on Node 22.13 — or raise `engines` to the version actually tested.

## Inform-tier Decisions

_Autonomous choices made during PRODUCE (P7), accepted as-is at the closure Gate (2026-12-10). Each was below the Gate threshold individually; recorded in a batch so the user can promote any of them later._

- **`PRAGMA busy_timeout = 5000` set at connection open** (in `openDb`, beside `PRAGMA foreign_keys`) rather than per transaction — so it applies to every statement rather than only the ones that remember to set it.
- **WAL deliberately left off**, despite DES-005 saying "consider WAL": on a `:memory:` database it is a no-op, and on the file database it creates `-wal`/`-shm` side files that would not inherit the restrictive `chmod 0600` DES-002 gives the main DB file.
- **A fixed fallback literal `request failed`** for a passthrough 4xx that is neither of the two real paths (400 malformed, 413 oversized). The range guard is implemented literally as specified — **but the claim that "no public request path reaches this fallback" is FALSE, corrected at `/gse:review` (RVW-804): `Content-Type: application/json; charset=iso-8859-1` raises HTTP 415 from body-parser and returns `415 {"error":"request failed"}`.** This is a sixth client-visible body, documented in no REQ, no Interface Contract, no preview and no test. The code comment and the commit message carry the same false claim and must not be relied on.
- **The capacity message literal** `"expense limit of 5000 reached"` — DES-004/DES-005 and `preview.md` name only a `"<safe capacity message>"`; the implementation mirrors the existing member path's wording (`member limit of 50 reached`). Not asserted verbatim by any test, deliberately.

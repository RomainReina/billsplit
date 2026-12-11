# BillSplit — final demo

**Sprint 9 · 7 minutes · one slide per part**

---

## 1 · Intro (1 min) — the domain, the user, the goals

**Domain.** Shared-flat expense splitting. A person who shares a flat records the bills they paid, sees each flatmate's net balance, and settles up in the fewest possible transfers. One web app, one container, one shared ledger — **no accounts**.

**User.** One person sharing a flat, entering expenses for themselves and 2–4 flatmates, on a single device. The ledger is one public, shared list.

**Goals of the product.**
- Record a bill someone paid and who shares it — a repayment is recorded the same way.
- See each flatmate's net balance; the balances always sum to **0.00**.
- Settle up with the **smallest number of transfers**.
- The data **survives a reload** and is visible on another browser.

---

## 2 · Delivered (2 min)

### Features

| Requirement | Name | Status |
|---|---|---|
| REQ-001 | Add an expense (with validation and repayment) | Delivered |
| REQ-002 | See each member's net balance | Delivered |
| REQ-003 | Show the fewest settle-up payments | Delivered |
| REQ-004 | Data survives a reload and is shared across browsers | Delivered |
| REQ-005 | Manage the flat's members | Delivered |
| REQ-006 | The API reports failures with an honest status code | Delivered |
| REQ-007 | The web page shows and edits the flat's data | Delivered |
| REQ-008 | See how each expense is split among its participants | Delivered |
| REQ-009 | The project is documented and demonstrable | Delivered |

All 9 functional requirements are delivered. The remaining backlog is non-requirement cleanups (TASK-010…019, all `could`). The final demo deck itself is this sprint's documentation task (TASK-026).

### Qualities

| NFR | Quality | Target | Met? |
|---|---|---|---|
| REQ-101 | Compatibility — deployment | One container, linux/arm64, ≤ 512 MB; `/` answers HTTP 200 within 2 min | Met — deployed and healthy (`miniproject-v05.gse.streamtex.org`, 512 MB limit) |
| REQ-102 | Performance | p95 ≤ 300 ms over 20 warm sequential requests on a 1,000-expense seed | Met — perf test TST-023 passes (budget 300 ms) |
| REQ-103 | Compatibility — browser | The page renders and its five sections work in a current desktop browser | Met — jsdom render test TST-040 passes |

### Artefacts

| Artefact | Path |
|---|---|
| Code — frontend SPA | `src/` (`App.tsx`, `api.ts`, `main.tsx`, `style.css`) |
| Code — server / API | `server/` (`app.ts`, `balances.ts`, `db.ts`, `index.ts`, `settle-up.ts`, `validation.ts`) |
| Tests | `tests/` (21 files, 97 tests) |
| Specification — requirements | `docs/sprints/sprint-09/reqs.md` |
| Specification — project intent | `docs/intent.md` |
| Design | `docs/sprints/sprint-09/design.md` |
| Test strategy | `docs/sprints/sprint-09/test-strategy.md` |
| Review findings | `docs/sprints/sprint-08/review.md` |
| README + demo script | `README.md` |
| Stack | `STACK.md` |
| GSE-One state | `.gse/` (`status.yaml`, `plan.yaml`, `backlog.yaml`, `decisions.md`) |
| Sprint history | `docs/sprints/`, `docs/archive/` |

---

## 3 · Numbers (2 min)

### Lines of code, tests and docs

Counted with `git ls-files … | xargs wc -l` (exact commands and raw output in the Appendix).

| Area | Path | Lines |
|---|---|---|
| Code | `src/` + `server/` | 1,289 |
| Tests | `tests/` | 1,861 |
| Docs | `docs/` | 10,324 |

### Test coverage

`@vitest/coverage-v8@4.1.12` (the vitest version) → `npx vitest run --coverage`. 97 / 97 tests pass in 21 files.

| File | % Stmts | % Branch | % Funcs | % Lines |
|---|---|---|---|---|
| **All files** | **93.47** | **88.01** | **95.69** | **95.50** |
| `server/app.ts` | 100 | 90.24 | 100 | 100 |
| `server/balances.ts` | 100 | 75 | 100 | 100 |
| `server/db.ts` | 100 | 92.85 | 100 | 100 |
| `server/settle-up.ts` | 97.77 | 91.89 | 100 | 98.61 |
| `src/App.tsx` | 87.82 | 89.01 | 93.10 | 90.47 |
| `src/api.ts` | 67.56 | 57.14 | 77.77 | 78.57 |

The configured minimum is 60 %; the project measures 93.47 % statements. Python coverage does not apply — this project is Node/TypeScript only.

---

## 4 · GSE-One (2 min)

### Strengths

- "GSE-One on OpenCode guides you step by step through the process, with gates." — moment: living the full sprint sequence (collect → assess → plan → design → tests → produce → review → deliver), each step announced.
- "It generates code, reviews it, and fixes it automatically." — moment: the produce → review → fix cycle, repeated each sprint.
- "It knows where I am in the lifecycle of my project. It gives you advice and always proposes many possibilities to close a step." — moment: a step-closing menu (a Gate).

### Weaknesses

- "I did vibecoding instead of vibe engineering. As I didn't challenge it at the beginning, it tried to go forward on its own and found some incoherence I could probably have seen before." — moment: at the very beginning, unchallenged.
- "I set /gse:hug with abstract sentences; I changed to concrete, with examples." — moment: an abstract explanation lost me (e.g. "what does *lexicographically* mean here?").
- "The deeper we are in the project, the more the sub-agents take time to process, as we have to wait until they finish." — moment: waiting on a review.

---

## Appendix — commands and raw output

```text
$ git ls-files src server | xargs wc -l
 1289 total

$ git ls-files tests | xargs wc -l
 1861 total

$ git ls-files 'docs/**' | xargs wc -l
 10324 total

$ npx vitest run --coverage
 RUN  v4.1.12 /home/student/ai4se/miniproject/.worktrees/sprint-09-task-demo-slides
      Coverage enabled with v8

 Test Files  21 passed (21)
      Tests  97 passed (97)
   Start at  14:35:31
   Duration  31.20s (transform 1.34s, setup 0ms, import 9.40s, tests 38.78s, environment 1.63s)

 % Coverage report from v8
----------------|---------|----------|---------|---------|----------------------
File            | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
----------------|---------|----------|---------|---------|----------------------
All files       |   93.47 |    88.01 |   95.69 |    95.5 |
 server         |   99.27 |     92.3 |     100 |   99.59 |
  app.ts        |     100 |    90.24 |     100 |     100 | 71,86,155,168
  balances.ts   |     100 |       75 |     100 |     100 | 62-69
  db.ts         |     100 |    92.85 |     100 |     100 | 216
  settle-up.ts  |   97.77 |    91.89 |     100 |   98.61 | 60
 src            |   82.89 |    83.03 |   89.47 |   87.96 |
  App.tsx       |   87.82 |    89.01 |    93.1 |   90.47 | ...7,147,180-183,291
  api.ts        |   67.56 |    57.14 |   77.77 |   78.57 | 33-45
----------------|---------|----------|---------|---------|----------------------

=============================== Coverage summary ===============================
Statements   : 93.47% ( 401/429 )
Branches     : 88.01% ( 213/242 )
Functions    : 95.69% ( 89/93 )
Lines        : 95.5% ( 361/378 )
================================================================================
```

Notes on the commands.
- `@vitest/coverage-v8` was already installed at `4.1.12`, matching `vitest@4.1.12`, so no install step changed any file.
- The coverage tool writes only to the git-ignored `coverage/` directory — it changed **no tracked file**.
- The Python command (`uv run --with pytest-cov pytest --cov=app --cov-report=term-missing`, then delete `.coverage`) was **not run**: this project has no Python application.

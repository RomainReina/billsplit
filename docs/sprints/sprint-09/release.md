---
gse:
  type: release
  sprint: 9
  branch: gse/sprint-09/integration
  traces:
    implements: [TASK-026]
  status: approved
  version: "0.9.0"
  tag: v0.9.0
  commit: 4354160
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Release Notes — 0.9.0

## Overview

Sprint 9 is a **documentation sprint**: it delivers the project's **final 7-minute demo deck** (`docs/demo/slides.md`) — Intro, Delivered (features / qualities / artefacts), Numbers (lines of code, tests and docs + test coverage), GSE-One (strengths / weaknesses) and an Appendix with the exact commands run and their raw output. No production code changed; the running app is identical to v0.8.0.

## What's New

### Features

_(none — no new application feature this sprint)_

### Improvements

- **Final demo deck** — a 7-minute, one-slide-per-part presentation at `docs/demo/slides.md`; every figure is counted (`git ls-files … | xargs wc -l`) or produced by the coverage tool — none invented (TASK-026, REQ-009).

### Bug Fixes

_(none)_

## Breaking Changes

_(none)_

| Change | Migration Steps |
|--------|-----------------|
| — | — |

## Quality Summary

| Metric               | Value     |
|----------------------|-----------|
| Test coverage        | 93.47 % statements / 95.5 % lines (minimum 60 %) |
| Tests passed         | 97 / 97 (21 files) |
| Review findings open | 3 (residual test/process items, carried since sprint 3) |
| Health score         | 8.1 |
| Security findings    | none new |

## Known Issues

| Issue                         | Severity | Workaround              |
|-------------------------------|----------|-------------------------|
| 3 residual test/process findings (RVW-1408/1409/1418/1421-class), carried since sprint 3 | LOW | tracked in the backlog; not code |
| Python coverage is not applicable (Node/TypeScript project) | — | documented in the deck's Appendix |

## Dependencies

_(no dependency changed this sprint)_

| Dependency         | Version  | Change                   |
|--------------------|----------|--------------------------|
| — | — | — |

## Installation / Upgrade

```bash
npm install
npm run test:run      # 97 tests, 21 files
npm run dev           # http://localhost:3000
```

## Contributors

- Romain (product owner) + GSE-One (agent)

## Sprint History

| Sprint | Goal                          | Items Completed |
|--------|-------------------------------|-----------------|
| 9      | The final demo deliverable: the 7-minute presentation slides | 1 (TASK-026) |

## Notes

Sprint 9 opened after the **Sprint Freeze gate** stopped a doc task from being added to the already-delivered sprint 8 — a successor sprint is the sanctioned path for work after a delivery. This is a documentation-only release; the application itself is unchanged from v0.8.0.

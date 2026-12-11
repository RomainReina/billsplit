---
gse:
  type: methodology-feedback
  sprint: 8
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [PLN-008]
    decided_by: [DEC-030]
---

# Methodology Feedback — Sprint 8

## Summary
Sprint 8 cleared the review debt (16 → 3 open findings) and **raised health (6.9 → 7.3)** — but the debt had slid for **four sprints** (S4–S7) because the plan only scheduled demo-critical work. Two themes, one MEDIUM: the plan needs a **debt counter**, and the `review.md` schema should distinguish **code** from **process** findings.

## Theme 1 — Debt slides when only features are planned *(MEDIUM)*
- **Observation.** The sprint-3/4 debt carried from sprint 3 until sprint 8 — **five sprints** — and was only scheduled once it *became* the sprint. Throughout, the `review_findings` health dimension sat **floored at 0** (the carried findings counted as open but were never surfaced as a planning signal), and the PLAN Gate never proposed a debt task. It was the user, not the methodology, who chose to clear it.
- **Source refs.** `docs/archive/sprint-03/review.md` ("Remaining open: RVW-1405..1421") ; the health trend S4–S7 (`review_findings` 0 every close); the sprint-8 promotion.
- **Proposed improvement.** At `/gse:plan --strategic`, surface a **debt counter** — the number of open HIGH/MEDIUM findings across all sprints — and propose a debt task when it exceeds a threshold (e.g. > 5 or growing for ≥ 2 sprints). The `review_findings` dimension already computes the number; it just isn't read at planning time.

## Theme 2 — Process findings are not closeable by code *(LOW)*
- **Observation.** Of the 3 residual findings, **none is code**: a missing manual screenshot (RVW-1409), a **post-approval AC append** needing a re-approval record (RVW-1418), and a self-certification/process note (RVW-1421). They are "open" in a way a patch cannot close — and they sit in the same counter as code findings, so the sprint-8 fix scope included them as if they were patches until triage showed otherwise.
- **Source refs.** RVW-1408/1409/1418/1421; the sprint-8 fix triage.
- **Proposed improvement.** Add a `kind: code | process` field to `review.md` findings. The `review_findings` health counter and the `/gse:fix` scope then treat a **process** finding as resolved by a **record** (attach the evidence, re-approve the REQ, note the self-review), not by a code patch — so the counter reflects reality and the fix plan is honest.

## Calibration note
- **P16 pushback thresholds (3/5/8): never fired (8 sprints)** — counters unwritten.
- **Findings density:** S6 *not measured* (DEC-029 waived); S7 6.7/pt; S8 n/a (a fix sprint).

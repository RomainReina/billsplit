---
id: LRN-001
artefact_type: learning
title: "Context grounding — why re-inventorying keeps the agent honest"
topic: context-grounding
sprint: 2
status: done
mode: quick
trigger: proactive
related_activity: /gse:collect
author: agent
created: "2026-12-10"
traces:
  triggered_by: []
  derives_from: [DES-003, INT-001]
---

# Context grounding — why re-inventorying keeps the agent honest

## Key Concepts

**Definition.** Context grounding is the act of re-reading the project's *real* artefacts from disk at the start of each work cycle, so the agent's next decisions are anchored to what the code actually is rather than to a recollection of what it was.

**Why it matters.** An AI pair does not carry memory of your project between sessions — not even between long stretches of one session. What it carries is a *context window*, and that window is rebuilt from files. Every inference the agent makes afterwards is therefore only as good as what the window got right. Grounding is not a formality: it is the step that bounds the reliability of everything downstream.

**The three ways context rots:**

| Failure shape | What happens |
|---|---|
| Summary drift | The agent trusts its own earlier summary of a file instead of re-reading the file itself. |
| Silent divergence | Code and design both change, but nothing re-reads one against the other. |
| Stale inventory | A decision is made against a project state that no longer exists. |

## How This Applies to Your Project

Your Sprint-1 artefacts contain a worked example of *silent divergence* — useful to look at, because REVIEW had to catch it:

- `docs/sprints/sprint-01/design.md` (DES-003) specified that all input validation happens at the API boundary, as a pure helper that never touches the database.
- What was actually produced was a `validateExpense` module that was DB-coupled and **had no caller** — a defensible piece of code, but not the one DES-003 described, and not reachable from any route.
- Nothing re-read DES-003 against the code between DESIGN and REVIEW, so the mismatch survived the whole produce phase. It surfaced only in REVIEW, as **RVW-215 [MEDIUM]** (validation placement diverges from DES-003) and **RVW-213 [MEDIUM]** (no error middleware, so the DES-003 `500` contract was unmet).

The lesson is not "the code was wrong". It is that the divergence was *invisible* until something re-read the design against the implementation. That re-read is exactly what `/gse:collect` (the inventory you just watched run) and the artefact re-reads at the start of REQS and DESIGN are for.

## Quick Reference Card

| Concept | Summary |
|---|---|
| Context grounding | Re-read real artefacts from disk at cycle start; don't trust recollection |
| Why it bounds quality | Any decision is only as reliable as the agent's current picture of the code |
| Your case | DES-003 validation boundary vs the built module → caught late as RVW-213 / RVW-215 |
| Cheap habit | Keep grounding a visible step (COLLECT); re-read the design the moment the code changes shape |
| Deeper resources | spec §P14 (Knowledge Transfer) · `docs/sprints/sprint-01/review.md` (RVW-213, RVW-215) · `docs/sprints/sprint-01/design.md` (DES-003) |

---
gse:
  type: preview
  sprint: 3
  branch: gse/sprint-03/integration
  preview_variant: scaffold
  scaffold_path: "."
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-008]
    implements: [REQ-007, REQ-103]
    decided_by: [DEC-019]
---

# Preview — Sprint 3

> **Variant: scaffold-as-preview (runnable page shell)** — chosen by the user. The shell is the PRODUCE base, not throwaway code (per the PREVIEW skill). It replaces the starter "Items" screen.

## TASK-008 — the first BillSplit page (UI)

A **single scrollable page** (`src/App.tsx`) with **three stacked sections**, per DES-006 / DEC-019:

- **Members** — the member list plus an "Add member" form, with a demo-data warning beside the input (DES-006 / RVW-1202).
- **Add expense** — a description and an amount field; the payer select and participant checkboxes are wired to `fetchMembers()` at PRODUCE (REQ-007 AC3).
- **Balances** — each member's net balance (placeholder: Alice +55.00, Bob −20.00, Carol −35.00).

Every displayed value is a React text node; raw-HTML injection props are forbidden (DES-006 / REQ-007 AC6, enforced by `tests/policy.test.ts` TST-021).

**Placeholder data** is marked with `PREVIEW:` comments and the submit handlers are **stubs** — not the production write path. PRODUCE replaces the placeholders with `src/api.ts` calls (DES-007) and re-reads after each mutation (DES-008). `src/api.ts` is deliberately left unchanged.

### Evidence

- `npm run typecheck` → exits 0.
- `npm run test:run` → **51/51 pass (11 files)**, including the updated `tests/App.test.tsx` for the shell and the existing `tests/policy.test.ts` (TST-021).

### How to view

- `npm run dev` → <http://localhost:3000> — the page renders with the placeholder data.

## UX Findings

_UX heuristic pass (Step 2.5, ux-advocate, 2026-12-11): RVW-1301..1307 — 0 HIGH / 3 MEDIUM / 4 LOW. The accessibility foundation already passes (contrast AA, visible focus, landmarks, labels, no injection sink, responsive)._

- **RVW-1301 (MEDIUM, resolved):** no status/error surface on submit. **Fixed in the shell** — each form now renders a `role="alert"` message, exercised by a PREVIEW placeholder.
- **RVW-1302 (MEDIUM, resolved):** empty states unshown. **Fixed** — explicit "no members" and "no expenses / all 0.00" states; the expense form shows "add a member first" and disables submit when there are no members.
- **RVW-1303 (MEDIUM, resolved):** amount field had no format affordance. **Fixed** — `type="number" min="0.01" step="0.01"`, placeholder `0.00`, label "Amount (euros)".
- **RVW-1304 (LOW, resolved):** balance sign explained — "A positive balance means the member is owed money."
- **RVW-1305 (LOW, accepted):** payer select + participant checkboxes deferred — **PRODUCE adds them.**
- **RVW-1306 (LOW, open):** `index.html` title still reads "miniproject". Deferred.
- **RVW-1307 (LOW, resolved):** the demo-data warning is linked to the inputs with `aria-describedby`.

## Inform-tier Decisions

- The preview renders **placeholder data** rather than live API calls, so it displays without a running server.
- The shell **replaces** the starter "Items" screen; `src/api.ts` is unchanged (PRODUCE adds the member/expense/balance functions).
- "Add member" is placed **inline inside the Members section**, not in a modal.

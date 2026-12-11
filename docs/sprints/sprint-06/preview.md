---
gse:
  type: preview
  sprint: 6
  branch: gse/sprint-06/integration
  preview_variant: wireframe
  status: approved
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [TASK-024]
    implements: [REQ-007]
    decided_by: [DES-011, DEC-026]
---

# Preview — Sprint 6

> **Variant: wireframe (increment).** The page already exists (v0.5.0); this previews the **new section** on it — no throwaway code, no scaffold. PRODUCE adds the section to `src/App.tsx` + the client call in `src/api.ts`.

## TASK-024 — the Settle-up section (REQ-007 AC8)

The page's sections, in order: **Members · Add expense · Expenses · Balances · *Settle-up (new)***.

### Before the click — just the button

```
┌──────────────────────────────────────────────┐
│ Balances                                     │
│   Alice   +55.00                             │
│   Bob     −20.00                             │
│   Carol   −35.00                             │
├──────────────────────────────────────────────┤
│ Settle-up                    [ Show settle-up ]│  ← the button (REQ-007 AC8)
└──────────────────────────────────────────────┘
```

### After the click — the list

```
┌──────────────────────────────────────────────┐
│ Settle-up                    [ Refresh ]      │  ← the button, now a refresh
│                                              │
│   Bob   → Alice        20.00                 │  ← one line per payment
│   Carol → Alice        35.00                 │    (endpoint order, DEC-024)
└──────────────────────────────────────────────┘
```

- Each line: **payer → payee** and the amount, resolved from the `member_id`s the page already loads.
- The **order is the endpoint's** (DEC-024), not re-sorted client-side.
- Amounts are shown from `amount_cents` (integer cents → `xx.xx`), **no client arithmetic**.

### States

| State | What the user sees |
|---|---|
| not yet clicked | the button only |
| clicked, payments exist | the list (above) |
| clicked, nothing owed (all zero) | **"Nothing to settle up."** |
| API error | the API's message under the section, page does not crash (REQ-006 pattern) |

### Edge cases to cover at TESTS

1. **All-zero balances** → the empty state (the endpoint returns `[]`).
2. **One member / no expenses** → empty state, not a blank panel.
3. **A single payment** → one line (no layout assumption of ≥ 2).
4. **Click twice** → refresh, no duplicate lines (replace, don't append).
5. **API error** → the message is shown; nothing is thrown to the console/render.

## UX notes (inline pass)

- **Consistency:** the section reuses the page's existing layout and the Balances-style list — no new visual language. Its place *below* Balances follows the money story (net balances → how to clear them).
- **Empty state is explicit** ("Nothing to settle up.") rather than an empty box — matching the page's other empty states (REQ-007 AC1/AC4).
- **The button's label changes** to **Refresh** after the first click, so its purpose is obvious on return.
- **Clarity:** the arrow (**→**) reads left-to-right as "pays", matching the endpoint's `from → to`. A one-line caption *"who pays whom"* sits beside the heading.
- **Not shown:** no totals, no "settled!" banner — out of scope (the user asked for the list).

## Inform-tier Decisions

- **Wireframe variant** — the page exists; a throwaway mockup would duplicate it. PRODUCE edits the real `src/App.tsx`.
- **The button toggles to "Refresh"** rather than disappearing — small, but it tells the user the view can be updated.
- **No client-side amount formatting helper beyond the page's existing `xx.xx`** — one money rule stays server-side.
- **The section renders even when there are no members** (button disabled with "Add a member first", matching the expense form).

## How to view (after PRODUCE)

- `npm run dev` → <http://localhost:3000> (once TASK-020 fixes the dev CSP), or the production build → click **Show settle-up**.

// Balances are DERIVED from the ledger on read (DES-001 / DEC-003): a pure domain module — no
// Express and no SQL. The route fetches members + expenses via the persistence layer and passes
// them in. Money is integer cents; uneven equal splits use largest remainder with ties broken by
// member join order (DEC-001). Because a payer is credited the whole amount and the participants
// are debited shares that sum to it, the balances sum to exactly 0 FOR A VALID LEDGER — i.e. every
// referenced payer_id and participant_id exists in `members`. (RVW-1004: the guards below skip an
// unknown id, so a ledger referencing a non-member does NOT sum to zero — the claim is conditional,
// not a construction guarantee. The precondition is guaranteed upstream by the DES-003 boundary
// validation and the foreign keys; it is not enforced here.)
import type { Expense, Member } from "./db.js";

export type Balance = { member_id: number; name: string; balance_cents: number };
export type Share = { member_id: number; share_cents: number };

// Split `amountCents` equally among `orderedIds` (already in member join order — ascending id).
// Every participant gets floor(amount / n); the first `amount % n` participants (by join order)
// each receive one extra cent. The shares always sum to exactly `amountCents`.
export function splitEqually(amountCents: number, orderedIds: number[]): Map<number, number> {
  const shares = new Map<number, number>();
  const n = orderedIds.length;
  if (n === 0) return shares;
  const base = Math.floor(amountCents / n);
  const remainder = amountCents % n;
  orderedIds.forEach((id, index) => {
    shares.set(id, base + (index < remainder ? 1 : 0));
  });
  return shares;
}

// Order participant ids by member join order (ascending) then split equally. This is the ONE place
// the "sort to join order, then largest-remainder" coupling lives (RVW-1519) — both `splitExpense`
// (per-expense shares) and `computeBalances` (net balances) go through it, so the money rule cannot
// drift between them (REQ-008's one-money-rule).
function orderedSplit(amountCents: number, participantIds: number[]): Array<[number, number]> {
  const orderedIds = [...participantIds].sort((a, b) => a - b);
  const shares = splitEqually(amountCents, orderedIds);
  // `orderedIds` is exactly the map's key set, so `get(id)` is never undefined (RVW-1507).
  return orderedIds.map((id) => [id, shares.get(id) as number]);
}

// DES-009 / DEC-021 (REQ-008): each participant's share of ONE expense — the SAME rule as the
// balances use (`splitEqually`), so the split shown per expense can never disagree with the
// balances. One definition of money. The shares sum to exactly `amountCents`.
export function splitExpense(amountCents: number, participantIds: number[]): Share[] {
  return orderedSplit(amountCents, participantIds).map(([member_id, share_cents]) => ({
    member_id,
    share_cents,
  }));
}

// Each member's net balance: what they paid minus what they owe on the expenses they share.
export function computeBalances(members: Member[], expenses: Expense[]): Balance[] {
  const balances: Balance[] = members.map((m) => ({
    member_id: m.id,
    name: m.name,
    balance_cents: 0,
  }));
  const byId = new Map(balances.map((b) => [b.member_id, b]));

  for (const expense of expenses) {
    const payer = byId.get(expense.payer_id);
    if (payer) payer.balance_cents += expense.amount_cents;

    // Participant order does not affect the split (design §Inform-tier): the shared helper
    // (RVW-1519) orders by member join order (ascending id) and splits with largest remainder, so
    // the cent is deterministic — and the balance and per-expense rules cannot drift.
    for (const [id, share] of orderedSplit(expense.amount_cents, expense.participant_ids)) {
      const participant = byId.get(id);
      if (participant) participant.balance_cents -= share;
    }
  }

  return balances;
}

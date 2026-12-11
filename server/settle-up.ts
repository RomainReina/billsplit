// Settle-up (DES-010 / DEC-023 / DEC-024, REQ-003). A pure domain module beside balances.ts — no
// Express, no SQL: the route derives balances (computeBalances) and passes them in. Its cost driver
// is the number of NON-ZERO balances, not the expense count.
//
// Rule (DEC-023): the EXACT minimum number of transfers when at most EXACT_MAX_NONZERO members have a
// non-zero balance; a bounded greedy fallback beyond. Output is deterministic (DEC-024): among the
// minimum solutions, the lexicographically smallest payment list, sorted by (from_member_id, to_member_id).
import type { Balance } from "./balances.js";

export type Payment = { from_member_id: number; to_member_id: number; amount_cents: number };

// The method-switch threshold (DEC-023): at most this many NON-ZERO balances -> the exact search
// (<= 2^8 combinations); beyond -> the greedy fallback. This is NOT a member cap (REQ-005 keeps 50).
export const EXACT_MAX_NONZERO = 8;

export function countNonZero(balances: Balance[]): number {
  let n = 0;
  for (const b of balances) if (b.balance_cents !== 0) n++;
  return n;
}

// Canonical order (DEC-024): by payer, then payee.
function comparePayments(a: Payment, b: Payment): number {
  return a.from_member_id - b.from_member_id || a.to_member_id - b.to_member_id;
}

// Lexicographic comparison of two sorted payment lists (DEC-024): first differing payment decides
// (payer, then payee, then amount); a strict prefix sorts first.
function lexLess(a: Payment[], b: Payment[]): boolean {
  const n = Math.min(a.length, b.length);
  for (let k = 0; k < n; k++) {
    const byOrder = comparePayments(a[k], b[k]);
    if (byOrder !== 0) return byOrder < 0;
    if (a[k].amount_cents !== b[k].amount_cents) return a[k].amount_cents < b[k].amount_cents;
  }
  return a.length < b.length;
}

// Greedy settlement of a set of balances that sums to 0: repeatedly the largest debtor pays the
// largest creditor (ties by ascending member id). Bounded to `debtors + creditors` iterations
// (RVW-1601): a balanced set always settles in <= debtors + creditors - 1 payments, so the loop
// cannot spin. Used only for groups that already sum to 0.
function greedySettle(balances: Balance[]): Payment[] {
  const debtors = balances
    .filter((b) => b.balance_cents < 0)
    .map((b) => ({ id: b.member_id, amount: -b.balance_cents }))
    .sort((a, b) => b.amount - a.amount || a.id - b.id);
  const creditors = balances
    .filter((b) => b.balance_cents > 0)
    .map((b) => ({ id: b.member_id, amount: b.balance_cents }))
    .sort((a, b) => b.amount - a.amount || a.id - b.id);

  const payments: Payment[] = [];
  let i = 0;
  let j = 0;
  const bound = debtors.length + creditors.length + 1; // guard: a balanced set needs strictly fewer
  let steps = 0;
  while (i < debtors.length && j < creditors.length) {
    if (++steps > bound) {
      throw new Error("settle-up: greedy did not terminate on a balanced input");
    }
    const amount = Math.min(debtors[i].amount, creditors[j].amount);
    payments.push({
      from_member_id: debtors[i].id,
      to_member_id: creditors[j].id,
      amount_cents: amount,
    });
    debtors[i].amount -= amount;
    creditors[j].amount -= amount;
    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }
  return payments;
}

// Exact minimum for <= EXACT_MAX_NONZERO non-zero balances. The minimum number of transfers is
// `n - p`, where p is the maximum number of groups the balances can be split into with each group
// summing to 0 (a group of size k needs k-1 transfers; the whole set needs n-1). We enumerate the
// zero-sum partitions, settle each group greedily, and keep the minimum-length list that is
// lexicographically smallest (DEC-024). n <= 8 keeps the enumeration tiny.
function exactSettle(nonzero: Balance[]): Payment[] {
  const n = nonzero.length;
  const amounts = nonzero.map((b) => b.balance_cents);
  const size = 1 << n;
  const subsetSum = new Array<number>(size).fill(0);
  for (let mask = 1; mask < size; mask++) {
    const low = mask & -mask;
    const idx = Math.log2(low);
    subsetSum[mask] = subsetSum[mask ^ low] + amounts[idx];
  }

  let best: Payment[] = [];
  let bestLen = Number.POSITIVE_INFINITY;
  const collect = (mask: number, groups: number[][]): void => {
    if (mask === 0) {
      const payments: Payment[] = [];
      for (const group of groups) {
        payments.push(...greedySettle(group.map((idx) => nonzero[idx])));
      }
      payments.sort(comparePayments);
      if (payments.length < bestLen || (payments.length === bestLen && lexLess(payments, best))) {
        best = payments;
        bestLen = payments.length;
      }
      return;
    }
    const low = mask & -mask; // partition the lowest still-unsettled member into one group
    for (let sub = mask; sub > 0; sub = (sub - 1) & mask) {
      if ((sub & low) === 0) continue; // every group must contain the lowest member
      if (subsetSum[sub] !== 0) continue; // groups must sum to 0
      const members: number[] = [];
      for (let bit = 0; bit < n; bit++) if (sub & (1 << bit)) members.push(bit);
      groups.push(members);
      collect(mask ^ sub, groups);
      groups.pop();
    }
  };
  collect(size - 1, []);
  return best;
}

// REQ-003 / DES-010. Precondition (RVW-1601): the balances sum to exactly 0 (a valid ledger does —
// see balances.ts). A violated precondition fails bounded (throws), it never loops.
export function settleUp(balances: Balance[]): Payment[] {
  let total = 0;
  for (const b of balances) total += b.balance_cents;
  if (total !== 0) {
    throw new Error("settle-up: balances must sum to 0 (DES-010 precondition)");
  }
  const nonzero = balances.filter((b) => b.balance_cents !== 0);
  const payments =
    nonzero.length <= EXACT_MAX_NONZERO ? exactSettle(nonzero) : greedySettle(nonzero);
  return payments.sort(comparePayments);
}

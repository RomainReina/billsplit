// TASK-005 acceptance tests — REQ-002: see each member's net balance.
// Balances are DERIVED from the ledger on read (DES-001 / DEC-003); money is integer cents and
// uneven equal splits use largest remainder with ties broken by member join order (DEC-001).
import { describe, expect, it } from "vitest";
import { computeBalances, splitEqually } from "../server/balances";
import type { Expense, Member } from "../server/db";

// ids are the join order: the first member added is id 1, and so on.
function members(...names: string[]): Member[] {
  return names.map((name, i) => ({ id: i + 1, name }));
}

function expense(
  id: number,
  amount_cents: number,
  payer_id: number,
  participant_ids: number[],
): Expense {
  return {
    id,
    description: `e${id}`,
    amount_cents,
    payer_id,
    participant_ids,
    created_at: "",
  };
}

function byName(balances: { name: string; balance_cents: number }[]): Record<string, number> {
  return Object.fromEntries(balances.map((b) => [b.name, b.balance_cents]));
}

describe("computeBalances (REQ-002, TASK-005)", () => {
  it("TST-004 net balances for one equal split: 90.00 by Alice among all three", () => {
    // REQ-002 AC1: 90.00 paid by Alice split equally -> Alice +60.00, Bob -30.00, Carol -30.00.
    const ms = members("Alice", "Bob", "Carol");
    const balances = computeBalances(ms, [expense(1, 9000, 1, [1, 2, 3])]);
    expect(byName(balances)).toEqual({ Alice: 6000, Bob: -3000, Carol: -3000 });
  });

  it("TST-005 net balances for two expenses sum to 0: 90.00 (Alice) + 15.00 (Bob)", () => {
    // REQ-002 AC2 (the task's acceptance criterion): Alice +55.00, Bob -20.00, Carol -35.00, sum 0.00.
    const ms = members("Alice", "Bob", "Carol");
    const balances = computeBalances(ms, [
      expense(1, 9000, 1, [1, 2, 3]),
      expense(2, 1500, 2, [1, 2, 3]),
    ]);
    expect(byName(balances)).toEqual({ Alice: 5500, Bob: -2000, Carol: -3500 });
    expect(balances.reduce((sum, b) => sum + b.balance_cents, 0)).toBe(0);
  });

  it("TST-006 uneven split uses largest remainder, ties broken by member join order", () => {
    // REQ-002 AC3: 10.00 (1000 cents) across Alice/Bob/Carol -> 334 / 333 / 333, sum 1000.
    const shares = splitEqually(1000, [1, 2, 3]);
    expect([shares.get(1), shares.get(2), shares.get(3)]).toEqual([334, 333, 333]);
    expect([...shares.values()].reduce((s, v) => s + v, 0)).toBe(1000);
  });

  it("TST-006b — remainder > 1 spreads one cent over the lowest-index ids (1000 / 7)", () => {
    // RVW-901: the split was under-tested — no case had a remainder greater than 1.
    // 1000 = 7*142 + 6, so the six lowest-index participants get 143 and the last gets 142.
    const shares = splitEqually(1000, [1, 2, 3, 4, 5, 6, 7]);
    expect([...shares.values()]).toEqual([143, 143, 143, 143, 143, 143, 142]);
    expect([...shares.values()].reduce((s, v) => s + v, 0)).toBe(1000);
  });

  it("TST-006c — n > 3 with remainder == 2 (1002 / 5)", () => {
    // RVW-901: nothing exercised a split across more than three participants.
    // 1002 = 5*200 + 2 -> the two lowest ids get 201.
    const shares = splitEqually(1002, [1, 2, 3, 4, 5]);
    expect([...shares.values()]).toEqual([201, 201, 200, 200, 200]);
    expect([...shares.values()].reduce((s, v) => s + v, 0)).toBe(1002);
  });

  it("returns an empty map for zero participants (no division by zero)", () => {
    // RVW-984: the n === 0 early return was never exercised.
    expect(splitEqually(1000, [])).toEqual(new Map());
  });

  it("returns an empty list when there are no members (empty store)", () => {
    expect(computeBalances([], [])).toEqual([]);
  });

  it("shows every member, including one with no expenses, at 0", () => {
    // REQ-002: every member has a balance, even before any expense involves them.
    const ms = members("Alice", "Bob");
    expect(byName(computeBalances(ms, []))).toEqual({ Alice: 0, Bob: 0 });
  });

  it("credits a payer who does not participate (payer differs from participants)", () => {
    // REQ-001 AC4 / DEC-002: 30.00 paid by Alice shared only by Bob and Carol.
    const ms = members("Alice", "Bob", "Carol");
    const balances = computeBalances(ms, [expense(1, 3000, 1, [2, 3])]);
    expect(byName(balances)).toEqual({ Alice: 3000, Bob: -1500, Carol: -1500 });
  });
});

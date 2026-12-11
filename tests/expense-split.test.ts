// TASK-022 acceptance tests (REQ-008) — splitExpense: each participant's share of one expense.
// TST-042, TST-043, TST-044. The rule is shared with computeBalances (splitEqually), so the
// split shown per expense and the balances can never disagree (DES-009 / DEC-021).
import { describe, expect, it } from "vitest";
import { splitEqually, splitExpense } from "../server/balances";

describe("splitExpense (REQ-008, TASK-022)", () => {
  it("TST-042 splits evenly and sums exactly (50.00 across three, join order)", () => {
    const shares = splitExpense(5000, [1, 2, 3]);
    expect(shares).toEqual([
      { member_id: 1, share_cents: 1667 },
      { member_id: 2, share_cents: 1667 },
      { member_id: 3, share_cents: 1666 },
    ]);
    expect(shares.reduce((sum, s) => sum + s.share_cents, 0)).toBe(5000);
  });

  it("TST-043 uses the balances' largest-remainder rule (10.00 across three)", () => {
    expect(splitExpense(1000, [1, 2, 3])).toEqual([
      { member_id: 1, share_cents: 334 },
      { member_id: 2, share_cents: 333 },
      { member_id: 3, share_cents: 333 },
    ]);
    const balanceRule = splitEqually(1000, [1, 2, 3]);
    expect(balanceRule.get(1)).toBe(334);
    expect(balanceRule.get(2)).toBe(333);
    expect(balanceRule.get(3)).toBe(333);
  });

  it("TST-044 handles a single participant and a payer who is not a participant", () => {
    // a repayment: payer Bob, sole participant Alice (REQ-001 AC3)
    expect(splitExpense(2000, [1])).toEqual([{ member_id: 1, share_cents: 2000 }]);
    // a payer not among the participants (REQ-001 AC4)
    expect(splitExpense(3000, [2, 3])).toEqual([
      { member_id: 2, share_cents: 1500 },
      { member_id: 3, share_cents: 1500 },
    ]);
  });

  it("is deterministic regardless of the input order (join order wins)", () => {
    expect(splitExpense(5000, [3, 1, 2])).toEqual(splitExpense(5000, [1, 2, 3]));
  });
});

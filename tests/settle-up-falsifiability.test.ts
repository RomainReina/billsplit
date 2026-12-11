// TST-053 falsifiability canary (RVW-1621). The ATDD red for TASK-006 was STRUCTURAL
// ("Cannot find module '../server/settle-up'") — it evidenced test-first ORDERING only, not that
// TST-053 can fail for its stated reason. This test makes the falsifiability REPRODUCIBLE: it runs a
// greedy settle-up (the approximation the exact branch must beat) on the REQ-003 AC4 counterexample
// and asserts greedy emits 4 payments, not the exact minimum of 3. If a future change makes settleUp
// return a greedy result, TST-053 fails — and this canary independently documents why.
import { describe, expect, it } from "vitest";
import type { Balance } from "../server/balances";
import { settleUp, type Payment } from "../server/settle-up";

// A verbatim mirror of the greedy rule (largest debtor pays largest creditor, ties by id).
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
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount);
    payments.push({ from_member_id: debtors[i].id, to_member_id: creditors[j].id, amount_cents: amount });
    debtors[i].amount -= amount;
    creditors[j].amount -= amount;
    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }
  return payments;
}

describe("TST-053 falsifiability canary (RVW-1621)", () => {
  // The REQ-003 AC4 counterexample (RVW-211): greedy 4, exact minimum 3.
  const AC4: Balance[] = [
    { member_id: 1, name: "Alice", balance_cents: -800 },
    { member_id: 2, name: "Bob", balance_cents: -800 },
    { member_id: 3, name: "Carol", balance_cents: -700 },
    { member_id: 4, name: "Dave", balance_cents: 800 },
    { member_id: 5, name: "Erin", balance_cents: 1500 },
  ];

  it("greedy emits 4 payments while the exact branch emits 3 — TST-053 discriminates the two", () => {
    expect(greedySettle(AC4)).toHaveLength(4); // the approximation TST-053 must reject
    expect(settleUp(AC4)).toHaveLength(3); // the true minimum
  });
});

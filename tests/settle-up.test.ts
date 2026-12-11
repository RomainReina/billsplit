// Settle-up (REQ-003, sprint 5, TASK-006). The exact minimum when <= 8 members have a non-zero
// balance; a bounded greedy fallback beyond (DEC-023); deterministic output = the lexicographically
// smallest payment list sorted by (from_member_id, to_member_id) (DEC-024 / OQ-008).
//
// TST-050 (integration) · TST-051..TST-056 (unit). TST-053 is the falsifiability check: it FAILS
// under a greedy implementation (the RVW-211 counterexample, 4 under greedy vs the 3 minimum).
import request from "supertest";
import { describe, expect, it } from "vitest";
import type { Balance } from "../server/balances";
import { createApp } from "../server/app";
import { addExpense, addMember, openDb } from "../server/db";
import { countNonZero, settleUp, type Payment } from "../server/settle-up";

// Build a Balance[] from [member_id, cents] pairs (name is unused by settle-up).
function balances(pairs: Array<[number, number]>): Balance[] {
  return pairs.map(([member_id, balance_cents]) => ({ member_id, name: `m${member_id}`, balance_cents }));
}

// Apply a payment list to a balance map and return the residual balances.
function applyPayments(input: Balance[], payments: Payment[]): Map<number, number> {
  const net = new Map(input.map((b) => [b.member_id, b.balance_cents]));
  for (const p of payments) {
    net.set(p.from_member_id, net.get(p.from_member_id)! + p.amount_cents);
    net.set(p.to_member_id, net.get(p.to_member_id)! - p.amount_cents);
  }
  return net;
}

describe("settle-up (REQ-003 / DES-010)", () => {
  // TST-050 — REQ-003 AC1 (integration, through the HTTP route).
  it("TST-050 returns the 2-payment demo answer in the DEC-024 order", async () => {
    const db = openDb(":memory:");
    const app = createApp(db);
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");
    const carol = addMember(db, "Carol");
    const ids = [alice.id, bob.id, carol.id];
    addExpense(db, { description: "dinner", amount_cents: 9000, payer_id: alice.id, participant_ids: ids });
    addExpense(db, { description: "taxi", amount_cents: 1500, payer_id: bob.id, participant_ids: ids });
    // 9000 by Alice + 1500 by Bob, both split -> +55.00 / -20.00 / -35.00 (REQ-002 AC2).

    const res = await request(app).get("/api/settle-up");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { from_member_id: bob.id, to_member_id: alice.id, amount_cents: 2000 },
      { from_member_id: carol.id, to_member_id: alice.id, amount_cents: 3500 },
    ]);
  });

  // TST-051 — REQ-003 AC2.
  it("TST-051 returns the 3-payment answer for the 4-member example", () => {
    const result = settleUp(balances([[1, 4000], [2, 1000], [3, -3000], [4, -2000]]));
    expect(result).toEqual([
      { from_member_id: 3, to_member_id: 1, amount_cents: 3000 },
      { from_member_id: 4, to_member_id: 1, amount_cents: 1000 },
      { from_member_id: 4, to_member_id: 2, amount_cents: 1000 },
    ]);
  });

  // TST-052 — REQ-003 AC3.
  it("TST-052 returns no payment when every balance is zero", () => {
    expect(settleUp(balances([[1, 0], [2, 0], [3, 0]]))).toEqual([]);
  });

  // TST-053 — REQ-003 AC4: the true minimum, not greedy's 4. Fails under a greedy implementation.
  it("TST-053 returns exactly 3 payments for the counterexample (greedy would emit 4)", () => {
    const result = settleUp(balances([[1, -800], [2, -800], [3, -700], [4, 800], [5, 1500]]));
    expect(result).toHaveLength(3);
    expect(result).toEqual([
      { from_member_id: 1, to_member_id: 4, amount_cents: 800 },
      { from_member_id: 2, to_member_id: 5, amount_cents: 800 },
      { from_member_id: 3, to_member_id: 5, amount_cents: 700 },
    ]);
  });

  // TST-053b — DEC-024 / OQ-008: the lexicographically smallest of the equally-minimal solutions.
  it("TST-053b picks the lexicographically smallest minimum solution", () => {
    // -10/-10/+10/+10 has two 2-payment solutions; sorted by (from,to), Alice->Carol wins.
    const result = settleUp(balances([[1, -1000], [2, -1000], [3, 1000], [4, 1000]]));
    expect(result).toEqual([
      { from_member_id: 1, to_member_id: 3, amount_cents: 1000 },
      { from_member_id: 2, to_member_id: 4, amount_cents: 1000 },
    ]);
  });

  // TST-053c — RVW-1610: DEC-024 is scoped to the partitions the solver ENUMERATES (zero-sum groups,
  // settled greedily), not to "all minimum solutions". Balances -600/-400/+500/+500 admit a single
  // minimum partition but multiple within-group splits; the shipped solver returns the lex-smallest
  // among the enumerated partitions, which is NOT the true global lex-min (1->3,100),(1->4,500),(2->3,400).
  // This test pins the narrowed contract so the wording and the behaviour cannot drift apart again.
  it("TST-053c pins the enumerated-partition tie-break (DEC-024 as narrowed by RVW-1610)", () => {
    const result = settleUp(balances([[1, -600], [2, -400], [3, 500], [4, 500]]));
    expect(result).toEqual([
      { from_member_id: 1, to_member_id: 3, amount_cents: 500 },
      { from_member_id: 1, to_member_id: 4, amount_cents: 100 },
      { from_member_id: 2, to_member_id: 4, amount_cents: 400 },
    ]);
  });

  // TST-054 — REQ-003 AC5: the shown solution is valid (clears all, creditor-ward, positive).
  it("TST-054 applies the shown payments to clear every balance", () => {
    const input = balances([[1, -800], [2, -800], [3, -700], [4, 800], [5, 1500]]);
    const result = settleUp(input);
    const before = new Map(input.map((b) => [b.member_id, b.balance_cents]));
    for (const p of result) {
      expect(p.amount_cents).toBeGreaterThan(0); // strictly positive
      expect(before.get(p.from_member_id)).toBeLessThan(0); // pays from a debtor
      expect(before.get(p.to_member_id)).toBeGreaterThan(0); // creditor-ward
    }
    const net = applyPayments(input, result);
    for (const b of input) expect(net.get(b.member_id)).toBe(0); // every balance cleared
  });

  // TST-055 — REQ-003 AC6 + DES-010: above 8 non-zero balances the fallback is used and bounded.
  it("TST-055 uses the fallback beyond 8 non-zero balances, clearing all within the bound", () => {
    // 4 debtors (total -1000) + 5 creditors (total +1000) = 9 non-zero balances.
    const input = balances([
      [1, -100], [2, -200], [3, -300], [4, -400],
      [5, 200], [6, 350], [7, 250], [8, 150], [9, 50],
    ]);
    expect(countNonZero(input)).toBe(9); // the branch guard selects the fallback
    const result = settleUp(input);
    // RVW-1609: AC6 requires every FALLBACK payment be creditor-ward and strictly positive — assert
    // the per-payment property here (it was only checked on the exact-branch counterexample before).
    const before = new Map(input.map((b) => [b.member_id, b.balance_cents]));
    for (const p of result) {
      expect(p.amount_cents).toBeGreaterThan(0); // strictly positive
      expect(before.get(p.from_member_id)).toBeLessThan(0); // pays from a debtor
      expect(before.get(p.to_member_id)).toBeGreaterThan(0); // creditor-ward
    }
    const net = applyPayments(input, result);
    for (const b of input) expect(net.get(b.member_id)).toBe(0); // every balance cleared
    expect(result.length).toBeLessThanOrEqual(4 + 5 - 1); // <= debtors + creditors - 1
  });

  // TST-056 — DES-010 precondition (RVW-1601): an unbalanced input must fail bounded, never loop.
  it("TST-056 throws on an unbalanced input (never loops)", () => {
    expect(() => settleUp(balances([[1, 100], [2, -50]]))).toThrow();
  });
});

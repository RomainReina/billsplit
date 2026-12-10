// TASK-005 integration acceptance tests — the Balances API contract (design §Interface Contracts).
// GET /api/balances -> 200 [{ member_id, name, balance_cents }], sum exactly 0 (DES-001).
// Data is seeded through the persistence layer (server/db.ts); TASK-004's POST /api/expenses is not
// on this branch — the balances route is what this task delivers.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, openDb } from "../server/db";

function byName(body: { name: string; balance_cents: number }[]): Record<string, number> {
  return Object.fromEntries(body.map((b) => [b.name, b.balance_cents]));
}

describe("GET /api/balances (REQ-002, TASK-005)", () => {
  it("TST-032 / TST-014 (balances half) — a repayment Bob -> Alice 20.00 moves 2000 between them", () => {
    // REQ-001 AC3 / DES-001: a repayment is an ordinary expense (payer = debtor Bob,
    // sole participant = creditor Alice — DEC-002 / intent.md / TASK-004).
    //
    // ATTRIBUTION NOTE (artefact conflict, reported to the orchestrator): REQ-001 AC3 states
    // "Alice is +20.00 and Bob is -20.00", but that is inconsistent with REQ-002 AC1 (its own
    // sibling criterion: "90.00 paid by Alice ... Alice +60.00") — AC1 pins the convention that the
    // PAYER is credited. Under that one uniform convention a repayment (payer Bob, sole participant
    // Alice) credits Bob +2000 and debits Alice -2000, exactly cancelling the debt (this is also the
    // settlement semantics DEC-002/intent.md describe). No single derivation can yield AC1's
    // "Alice +60" and AC3's "Alice +20" together; AC3's sign/attribution is the outlier. This test
    // asserts the AC1-consistent behaviour the rest of the system requires.
    const db = openDb(":memory:");
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");
    addExpense(db, {
      description: "repayment",
      amount_cents: 2000,
      payer_id: bob.id,
      participant_ids: [alice.id],
    });

    const app = createApp(db);
    return request(app)
      .get("/api/balances")
      .then((res) => {
        expect(res.status).toBe(200);
        expect(byName(res.body)).toEqual({ Alice: -2000, Bob: 2000 });
        expect(res.body.reduce((s: number, r: { balance_cents: number }) => s + r.balance_cents, 0)).toBe(0);
      });
  });

  it("returns one row per member in the contract shape and the balances sum to exactly 0", async () => {
    const db = openDb(":memory:");
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");
    const carol = addMember(db, "Carol");
    addExpense(db, { description: "rent", amount_cents: 9000, payer_id: alice.id, participant_ids: [alice.id, bob.id, carol.id] });
    addExpense(db, { description: "taxi", amount_cents: 1500, payer_id: bob.id, participant_ids: [alice.id, bob.id, carol.id] });

    const app = createApp(db);
    const res = await request(app).get("/api/balances");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    for (const row of res.body) {
      expect(Object.keys(row).sort()).toEqual(["balance_cents", "member_id", "name"]);
    }
    expect(byName(res.body)).toEqual({ Alice: 5500, Bob: -2000, Carol: -3500 });
    expect(res.body.reduce((s: number, r: { balance_cents: number }) => s + r.balance_cents, 0)).toBe(0);
  });

  it("an empty store returns an empty list", async () => {
    const app = createApp(openDb(":memory:"));
    const res = await request(app).get("/api/balances");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

// TASK-005 integration acceptance tests — the Balances API contract (design §Interface Contracts).
// GET /api/balances -> 200 [{ member_id, name, balance_cents }], sum exactly 0 (DES-001).
// Data is seeded through the persistence layer (server/db.ts); TASK-004's POST /api/expenses is not
// on this branch — the balances route is what this task delivers.
//
// RVW-941 [HIGH] — RECORD OF AN atdd ORACLE VIOLATION (not repaired by reverting; see below).
// The repayment oracle below was AMENDED in place after its red commit: `dd96017` -> `95f6393`
// (`git reflog show gse/sprint-02/feat/balances`). The amend rewrote the expectation from the
// original inverted `{ Alice: 2000, Bob: -2000 }` to the shipped `{ Alice: -2000, Bob: 2000 }` and
// ADDED the route-level sum assertion, which did not exist in the original commit
// (`git diff dd96017 95f6393 -- tests/balances-api.test.ts`). Consequence, stated plainly: NO
// commit on this branch contains the SHIPPED assertion in a red state — the first red run proved
// ordering (a missing module), and the value-level red was taken against a different oracle.
// `95f6393`'s message also mis-cites "TST-004/REQ-001 AC3" — TST-004 is the equal-split test; the
// AC3 test is TST-014/TST-032. The violation cannot be undone (amending the message would change
// the SHA every downstream artefact cites, RVW-806), so it is recorded here and re-derived below.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, openDb } from "../server/db";

function byName(body: { name: string; balance_cents: number }[]): Record<string, number> {
  return Object.fromEntries(body.map((b) => [b.name, b.balance_cents]));
}

describe("GET /api/balances (REQ-002, TASK-005)", () => {
  it("TST-032 / TST-014 (balances half) — a repayment Bob -> Alice 20.00 credits the payer (Bob +2000, Alice -2000)", () => {
    // REQ-001 AC3 (CORRECTED at DEC-015) / REQ-002 AC1 / DES-001: a repayment is an ordinary
    // expense (payer = debtor Bob, sole participant = creditor Alice — DEC-002 / intent.md).
    //
    // RVW-941 — THE ORACLE DERIVATION, stated here rather than only inside the amended commit.
    // REQ-002 AC1 pins the one convention: the PAYER is credited the amount (Alice paid 90.00 ->
    // Alice +60.00). Applying that single rule to this row — payer Bob, participant Alice —
    // credits Bob +2000 and debits Alice -2000: the debtor's position rises, the creditor's falls,
    // and the debt is cancelled. This is exactly what a repayment must do, and it needs no special
    // case. AC3's original "Alice +20.00 / Bob -20.00" is the outlier and was corrected (DEC-015,
    // a Gate — a requirement contradiction cannot be self-adjudicated).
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

  it("TST-014 / TST-032 — a repayment SETTLES the debt it settles, so the balances return to zero", () => {
    // RVW-941's re-derivation, added in its OWN commit instead of amending a red one.
    // This assertion does not restate the oracle above — it is derived differently. Settlement
    // semantics (REQ-001 AC3) imply the invariant directly, with no appeal to the sign convention:
    // if Alice fronts 20.00 split with Bob, and Bob later repays Alice that same 10.00 share, then
    // both positions must be exactly zero again — whatever the split rule or the sign convention.
    // A settlement that does not restore zero is wrong under ANY convention, so this holds
    // independently of the disputed AC3 reading and cannot have been tuned to the implementation.
    const db = openDb(":memory:");
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");
    addExpense(db, {
      description: "lunch",
      amount_cents: 2000,
      payer_id: alice.id,
      participant_ids: [alice.id, bob.id],
    });
    addExpense(db, {
      description: "repayment",
      amount_cents: 1000,
      payer_id: bob.id,
      participant_ids: [alice.id],
    });

    const app = createApp(db);
    return request(app)
      .get("/api/balances")
      .then((res) => {
        expect(res.status).toBe(200);
        expect(byName(res.body)).toEqual({ Alice: 0, Bob: 0 });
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

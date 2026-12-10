// TASK-002 acceptance test — REQ-001: store an expense with its participants and read it back.
import { describe, expect, it } from "vitest";
import { addExpense, addMember, listExpenses, openDb } from "../server/db";

describe("expenses data model (REQ-001, TASK-002)", () => {
  it("TST-015 stores an expense of 90.00 paid by Alice shared by all three and reads it back", () => {
    const db = openDb(":memory:");
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");
    const carol = addMember(db, "Carol");

    const created = addExpense(db, {
      description: "rent",
      amount_cents: 9000,
      payer_id: alice.id,
      participant_ids: [alice.id, bob.id, carol.id],
    });
    expect(created.amount_cents).toBe(9000);
    expect(created.payer_id).toBe(alice.id);

    const list = listExpenses(db);
    expect(list).toHaveLength(1);
    expect([...list[0].participant_ids].sort((a, b) => a - b)).toEqual(
      [alice.id, bob.id, carol.id],
    );
    // RVW-210 normalization: create and list agree on participant order.
    expect(created.participant_ids).toEqual(list[0].participant_ids);
  });

  it("rolls back and stores nothing when a participant is unknown (RVW-212)", () => {
    const db = openDb(":memory:");
    const alice = addMember(db, "Alice");
    expect(() =>
      addExpense(db, {
        description: "rent",
        amount_cents: 9000,
        payer_id: alice.id,
        participant_ids: [999],
      }),
    ).toThrow();
    expect(listExpenses(db)).toEqual([]);
  });
});

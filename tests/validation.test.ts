// TASK-003 acceptance test — REQ-001 AC2: expense validation (accept / reject + boundaries).
import { describe, expect, it } from "vitest";
import { addMember, openDb } from "../server/db";
import { validateExpense } from "../server/validation";

function dbWithMembers() {
  const db = openDb(":memory:");
  const a = addMember(db, "Alice");
  const b = addMember(db, "Bob");
  const c = addMember(db, "Carol");
  return { db, a, b, c };
}

describe("validateExpense (REQ-001 AC2, TASK-003)", () => {
  it("TST-002 accepts a valid expense (90.00 by Alice shared by all three)", () => {
    const { db, a, b, c } = dbWithMembers();
    const result = validateExpense(db, {
      description: "rent",
      amount_cents: 9000,
      payer_id: a.id,
      participant_ids: [a.id, b.id, c.id],
    });
    expect(result.ok).toBe(true);
  });

  it("TST-002 rejects every invalid input", () => {
    const { db, a, b, c } = dbWithMembers();
    const invalid = [
      { description: "rent", amount_cents: 0, payer_id: a.id, participant_ids: [a.id] },
      { description: "rent", amount_cents: -5, payer_id: a.id, participant_ids: [a.id] },
      { description: "rent", amount_cents: 1.5, payer_id: a.id, participant_ids: [a.id] },
      { description: "rent", amount_cents: "100", payer_id: a.id, participant_ids: [a.id] },
      { description: "rent", amount_cents: 100000001, payer_id: a.id, participant_ids: [a.id] },
      { description: "", amount_cents: 9000, payer_id: a.id, participant_ids: [a.id] },
      { description: "x".repeat(201), amount_cents: 9000, payer_id: a.id, participant_ids: [a.id] },
      { description: "rent", amount_cents: 9000, payer_id: 999, participant_ids: [a.id] },
      { description: "rent", amount_cents: 9000, payer_id: a.id, participant_ids: [] },
      { description: "rent", amount_cents: 9000, payer_id: a.id, participant_ids: [a.id, a.id] },
      { description: "rent", amount_cents: 9000, payer_id: a.id, participant_ids: [999] },
    ];
    for (const input of invalid) {
      expect(validateExpense(db, input).ok, JSON.stringify(input)).toBe(false);
    }
    // unused members b/c keep the fixture honest
    expect(b.id).toBeGreaterThan(0);
    expect(c.id).toBeGreaterThan(0);
  });

  it("TST-002 accepts the valid boundaries (amount 1 and 100000000, description 200)", () => {
    const { db, a } = dbWithMembers();
    expect(
      validateExpense(db, { description: "x".repeat(200), amount_cents: 1, payer_id: a.id, participant_ids: [a.id] }).ok,
    ).toBe(true);
    expect(
      validateExpense(db, { description: "rent", amount_cents: 100000000, payer_id: a.id, participant_ids: [a.id] }).ok,
    ).toBe(true);
  });
});

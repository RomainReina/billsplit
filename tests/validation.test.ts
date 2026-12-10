// TASK-003 acceptance test — REQ-001 AC2: expense validation (accept / reject + boundaries).
// RVW-215/302: validateExpense is pure — the caller passes the member-id set.
import { describe, expect, it } from "vitest";
import { addMember, listMembers, openDb } from "../server/db";
import { validateExpense } from "../server/validation";

function memberSet(...names: string[]) {
  const db = openDb(":memory:");
  const ids = names.map((n) => addMember(db, n).id);
  const set = new Set(listMembers(db).map((m) => m.id));
  return { db, ids, set };
}

describe("validateExpense (REQ-001 AC2, TASK-003)", () => {
  it("TST-001 accepts a valid expense (90.00 by Alice shared by all three)", () => {
    const { ids, set } = memberSet("Alice", "Bob", "Carol");
    const result = validateExpense(
      { description: "rent", amount_cents: 9000, payer_id: ids[0], participant_ids: ids },
      set,
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.amount_cents).toBe(9000);
  });

  it("TST-002 rejects every invalid input", () => {
    const { ids, set } = memberSet("Alice", "Bob", "Carol");
    const [a] = ids;
    const invalid: unknown[] = [
      null,
      { description: "rent", amount_cents: 0, payer_id: a, participant_ids: [a] },
      { description: "rent", amount_cents: -5, payer_id: a, participant_ids: [a] },
      { description: "rent", amount_cents: 1.5, payer_id: a, participant_ids: [a] },
      { description: "rent", amount_cents: "100", payer_id: a, participant_ids: [a] },
      { description: "rent", amount_cents: null, payer_id: a, participant_ids: [a] },
      { description: "rent", amount_cents: 100000001, payer_id: a, participant_ids: [a] },
      { description: "", amount_cents: 9000, payer_id: a, participant_ids: [a] },
      { description: "x".repeat(201), amount_cents: 9000, payer_id: a, participant_ids: [a] },
      { description: "rent", amount_cents: 9000, payer_id: 999, participant_ids: [a] },
      { description: "rent", amount_cents: 9000, payer_id: a, participant_ids: [] },
      { description: "rent", amount_cents: 9000, payer_id: a, participant_ids: [a, a] },
      { description: "rent", amount_cents: 9000, payer_id: a, participant_ids: [999] },
    ];
    for (const input of invalid) {
      expect(validateExpense(input, set).ok, JSON.stringify(input)).toBe(false);
    }
  });

  it("TST-002 accepts the valid boundaries (amount 1 and 100000000, description 200)", () => {
    const { ids, set } = memberSet("Alice");
    const [a] = ids;
    expect(
      validateExpense({ description: "x".repeat(200), amount_cents: 1, payer_id: a, participant_ids: [a] }, set).ok,
    ).toBe(true);
    expect(
      validateExpense({ description: "rent", amount_cents: 100000000, payer_id: a, participant_ids: [a] }, set).ok,
    ).toBe(true);
  });
});

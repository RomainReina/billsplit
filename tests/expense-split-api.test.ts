// TST-045 (integration, black-box HTTP via supertest) — REQ-008 AC5: GET /api/expenses carries
// each participant's share, and they sum exactly to the expense amount.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, openDb } from "../server/db";

describe("GET /api/expenses — per-participant shares (REQ-008 AC5, TASK-022)", () => {
  it("TST-045 returns shares per expense summing exactly to the amount", async () => {
    const db = openDb(":memory:");
    const app = createApp(db);
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");
    const carol = addMember(db, "Carol");
    addExpense(db, {
      description: "meal",
      amount_cents: 5000,
      payer_id: alice.id,
      participant_ids: [alice.id, bob.id, carol.id],
    });

    const res = await request(app).get("/api/expenses");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    const [expense] = res.body;
    expect(expense.shares).toEqual([
      { member_id: alice.id, share_cents: 1667 },
      { member_id: bob.id, share_cents: 1667 },
      { member_id: carol.id, share_cents: 1666 },
    ]);
    const total = expense.shares.reduce(
      (sum: number, s: { share_cents: number }) => sum + s.share_cents,
      0,
    );
    expect(total).toBe(expense.amount_cents);
  });

  it("TST-049 creates an expense with NO shares (the POST shape) while the GET carries them", async () => {
    const db = openDb(":memory:");
    const app = createApp(db);
    addMember(db, "Alice");
    const created = await request(app)
      .post("/api/expenses")
      .send({ description: "x", amount_cents: 100, payer_id: 1, participant_ids: [1] });
    expect(created.status).toBe(201);
    // DES-009 exposes shares on the GET listing only — the POST response must not promise them.
    expect(created.body.shares).toBeUndefined();
    expect(created.body.amount_cents).toBe(100);
  });
});

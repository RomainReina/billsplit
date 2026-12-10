// TST-023 — REQ-102: balances respond quickly. p95 <= 300 ms over 20 warm sequential requests,
// single client, on a 1,000-expense seed. Derived-on-read (DES-001), so this exercises the full
// recompute path. The budget is generous (the computation is O(expenses x participants)); a warm-up
// request absorbs the first-request / JIT cost so the measurement reflects the steady state.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, listMembers, openDb } from "../server/db";

const SEED_EXPENSES = 1000;
const REQUESTS = 20;
const P95_BUDGET_MS = 300;

describe("TST-023 — GET /api/balances performance (REQ-102)", () => {
  it(`p95 <= ${P95_BUDGET_MS} ms over ${REQUESTS} warm requests on a ${SEED_EXPENSES}-expense seed`, async () => {
    const db = openDb(":memory:");
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");
    const carol = addMember(db, "Carol");
    const ids = [alice.id, bob.id, carol.id];

    for (let i = 0; i < SEED_EXPENSES; i++) {
      addExpense(db, {
        description: `e${i}`,
        amount_cents: 100 + (i % 900),
        payer_id: ids[i % ids.length],
        participant_ids: ids,
      });
    }
    expect(listMembers(db)).toHaveLength(3);

    const app = createApp(db);
    // Warm-up: the first request pays any one-off setup cost and is not measured.
    expect((await request(app).get("/api/balances")).status).toBe(200);

    const durations: number[] = [];
    for (let i = 0; i < REQUESTS; i++) {
      const started = Date.now();
      const res = await request(app).get("/api/balances");
      durations.push(Date.now() - started);
      expect(res.status).toBe(200);
    }

    const sorted = [...durations].sort((a, b) => a - b);
    const p95 = sorted[Math.ceil(0.95 * REQUESTS) - 1];
    expect(p95).toBeLessThanOrEqual(P95_BUDGET_MS);
  });
});

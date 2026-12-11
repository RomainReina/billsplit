// TST-048 — REQ-102 (widened to GET /api/expenses): the expenses listing, which now carries each
// expense's per-participant shares (REQ-008 / DES-009), still answers within the p95 budget.
// p95 <= 300 ms over 20 warm sequential requests, single client, on a 1,000-expense seed.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, openDb } from "../server/db";

const SEED_EXPENSES = 1000;
const REQUESTS = 20;
const P95_BUDGET_MS = 300;

describe("TST-048 — GET /api/expenses (with shares) performance (REQ-102)", () => {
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

    const app = createApp(db);
    // Warm-up absorbs the first-request cost.
    expect((await request(app).get("/api/expenses")).status).toBe(200);

    const durations: number[] = [];
    for (let i = 0; i < REQUESTS; i++) {
      const started = Date.now();
      const res = await request(app).get("/api/expenses");
      durations.push(Date.now() - started);
      expect(res.status).toBe(200);
    }

    const sorted = [...durations].sort((a, b) => a - b);
    const p95 = sorted[Math.ceil(0.95 * REQUESTS) - 1];
    expect(p95).toBeLessThanOrEqual(P95_BUDGET_MS);
  });
});

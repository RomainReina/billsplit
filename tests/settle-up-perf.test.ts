// TST-057 — REQ-102 (widened in sprint 5 to include GET /api/settle-up): p95 <= 300 ms over 20 warm
// sequential requests, single client, on the 1,000-expense seed. Note (RVW-1605): settle-up's cost
// driver is the number of NON-ZERO balances, not the expense count — with 3 members the settled set
// is within the exact branch (<= 8 non-zero), which is the path this measurement exercises.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, listMembers, openDb } from "../server/db";

const SEED_EXPENSES = 1000;
const REQUESTS = 20;
const P95_BUDGET_MS = 300;

describe("TST-057 — GET /api/settle-up performance (REQ-102)", () => {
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
    expect((await request(app).get("/api/settle-up")).status).toBe(200);

    const durations: number[] = [];
    for (let i = 0; i < REQUESTS; i++) {
      const started = Date.now();
      const res = await request(app).get("/api/settle-up");
      durations.push(Date.now() - started);
      expect(res.status).toBe(200);
    }

    const sorted = [...durations].sort((a, b) => a - b);
    const p95 = sorted[Math.ceil(0.95 * REQUESTS) - 1];
    expect(p95).toBeLessThanOrEqual(P95_BUDGET_MS);
  });
});

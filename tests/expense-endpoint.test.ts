// TASK-004 acceptance tests (integration, black-box HTTP via supertest).
// REQ-001 (AC1, AC2, AC3, AC5) + REQ-005 (AC3) + REQ-006 (AC1, AC2, AC4).
// TST-013, TST-014, TST-015 (API form), TST-022, TST-025, TST-026, TST-027.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, countExpenses, openDb } from "../server/db";
import type { DatabaseSync } from "node:sqlite";

// Fresh in-memory database + app for each test (mirrors tests/api.test.ts).
function fresh() {
  const db = openDb(":memory:");
  return { db, app: createApp(db) };
}

// The canary: a string that must never appear in a response body (REQ-006 AC4).
const CANARY = "ZZCANARY9f3";

describe("POST /api/expenses — storage (REQ-001 AC1/AC3, REQ-005 AC3)", () => {
  it("TST-015 stores a valid expense and reads it back with GET /api/expenses", async () => {
    const { db, app } = fresh();
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");
    const carol = addMember(db, "Carol");

    const created = await request(app).post("/api/expenses").send({
      description: "rent",
      amount_cents: 9000,
      payer_id: alice.id,
      participant_ids: [alice.id, bob.id, carol.id],
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      description: "rent",
      amount_cents: 9000,
      payer_id: alice.id,
    });

    const list = await request(app).get("/api/expenses");
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    expect([...list.body[0].participant_ids].sort((a: number, b: number) => a - b)).toEqual(
      [alice.id, bob.id, carol.id].sort((a, b) => a - b),
    );
  });

  it("TST-014 (storage half) stores a repayment (Bob pays Alice 20.00) as an ordinary expense", async () => {
    // REQ-001 AC3: payer = debtor, sole participant = creditor.
    // RVW-784: the BALANCES half of TST-014 (GET /api/balances → Alice +2000 /
    // Bob -2000) does NOT exist yet — that endpoint is TASK-005 — so it is declared
    // as its own test id, TST-032, in test-strategy.md. Carrying the whole spec
    // under TST-014 made a grep-based implementation check report TST-014 as
    // "implemented" while half of it was missing; TST-032 now stays visible as
    // unimplemented until TASK-005 lands.
    const { db, app } = fresh();
    const alice = addMember(db, "Alice");
    const bob = addMember(db, "Bob");

    const created = await request(app).post("/api/expenses").send({
      description: "repayment",
      amount_cents: 2000,
      payer_id: bob.id,
      participant_ids: [alice.id],
    });
    expect(created.status).toBe(201);

    const list = await request(app).get("/api/expenses");
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject({ amount_cents: 2000, payer_id: bob.id });
    expect(list.body[0].participant_ids).toEqual([alice.id]);
  });

  it("TST-013 refuses an unknown payer and an unknown participant with 400", async () => {
    const { db, app } = fresh();
    const alice = addMember(db, "Alice");

    const badPayer = await request(app).post("/api/expenses").send({
      description: "rent",
      amount_cents: 9000,
      payer_id: 99,
      participant_ids: [alice.id],
    });
    expect(badPayer.status).toBe(400);
    expect(badPayer.body).toHaveProperty("error");

    const badParticipant = await request(app).post("/api/expenses").send({
      description: "rent",
      amount_cents: 9000,
      payer_id: alice.id,
      participant_ids: [99],
    });
    expect(badParticipant.status).toBe(400);
    expect(badParticipant.body).toHaveProperty("error");

    expect(countExpenses(db)).toBe(0);
  });

  it("TST-022 refuses an invalid expense with 400 and stores nothing", async () => {
    const { db, app } = fresh();
    const alice = addMember(db, "Alice");

    const invalid = [
      { description: "rent", amount_cents: 0, payer_id: alice.id, participant_ids: [alice.id] },
      { description: "", amount_cents: 9000, payer_id: alice.id, participant_ids: [alice.id] },
      { description: "rent", amount_cents: 9000, payer_id: alice.id, participant_ids: [] },
    ];
    for (const body of invalid) {
      const res = await request(app).post("/api/expenses").send(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body).toHaveProperty("error");
    }
    expect(countExpenses(db)).toBe(0);
  });
});

// --- TST-025 — REQ-001 AC5: the expense cap boundary (both ends asserted, RVW-603) ---
describe("POST /api/expenses — the 5,000-expense cap (REQ-001 AC5, DES-005, DEC-012)", () => {
  it("TST-025 accepts the 5,000th expense and refuses the 5,001st with 400", async () => {
    const db: DatabaseSync = openDb(":memory:");
    const alice = addMember(db, "Alice");

    // Given 4,999 expenses are stored.
    for (let i = 0; i < 4999; i++) {
      addExpense(db, {
        description: "seed",
        amount_cents: 100,
        payer_id: alice.id,
        participant_ids: [alice.id],
      });
    }
    expect(countExpenses(db)).toBe(4999);

    const app = createApp(db);
    const body = {
      description: "the 5,000th",
      amount_cents: 9000,
      payer_id: alice.id,
      participant_ids: [alice.id],
    };

    // When the 5,000th is submitted, then it is accepted and the count becomes 5,000.
    // (A bound written off-by-one — `>=` instead of `>` — fails here.)
    const accepted = await request(app).post("/api/expenses").send(body);
    expect(accepted.status).toBe(201);
    expect(countExpenses(db)).toBe(5000);

    // Given 5,000 are stored, when a 5,001st is submitted, then it is refused with
    // 400 {error} and the count stays 5,000.
    const refused = await request(app).post("/api/expenses").send(body);
    expect(refused.status).toBe(400);
    expect(refused.body).toHaveProperty("error");
    expect(countExpenses(db)).toBe(5000);
  });
});

// --- TST-026/027 — REQ-006 AC1/AC2/AC4: the fixed literals, no echoed input ---
describe("the API error contract over HTTP (REQ-006, DES-004, DEC-011)", () => {
  it("TST-026 answers a malformed JSON body with 400 and the fixed literal, echoing nothing", async () => {
    const { db, app } = fresh();
    addMember(db, "Alice");

    // Malformed JSON (missing closing brace) carrying the canary.
    const malformed = `{"description":"${CANARY}"`;
    const res = await request(app)
      .post("/api/expenses")
      .set("Content-Type", "application/json")
      .send(malformed);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "invalid JSON body" });
    // AC4 on this path is satisfied BY THE EXACT LITERAL above — that is the
    // assertion that falsifies (an implementation echoing `err.message` fails it).
    expect(res.text).not.toContain(CANARY);
    // RVW-782: the former "re-encoded form" assertion is deliberately GONE. It was
    // `JSON.stringify(CANARY).slice(1, -1)`, which for this canary is character-
    // identical to `CANARY` — the same check twice, unable to fail independently.
    // Since the response body is a fixed literal, *any* "does not contain X" clause
    // here is vacuous by construction; the literal assertion is the falsifier.
  });

  it("TST-027 answers an oversized body with 413 and the fixed literal, echoing nothing", async () => {
    const { db, app } = fresh();
    addMember(db, "Alice");

    // RVW-781: the canary now sits in the READABLE PREFIX. Previously it was
    // appended after 200 KB, so it could never be emitted by any implementation.
    // Be precise about what that buys: body-parser refuses on the declared
    // Content-Length WITHOUT reading the stream, so the prefix is not normally
    // read either — the fixed-literal assertion above is what does the real work.
    // Prefixing the canary at least makes an echo detectable if the parser ever
    // buffers before deciding.
    const oversized = CANARY + "a".repeat(200 * 1024);
    const res = await request(app)
      .post("/api/expenses")
      .set("Content-Type", "application/json")
      .send(oversized);

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: "request body too large" });
    expect(res.text).not.toContain(CANARY);
  });
});

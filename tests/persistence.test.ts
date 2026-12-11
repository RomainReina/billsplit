// TST-062 (integration) — REQ-004 AC2 (TASK-007): a file-backed SQLite DB under DATA_DIR survives a
// close/re-open (a server restart). NOTE: the persistence itself shipped in sprint 1 (server/db.ts);
// this is the missing verification test for REQ-004's restart criterion, not new code (the plan's
// "TASK-007 may already be done" risk).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, openDb } from "../server/db";

describe("TST-062 — data survives a restart (REQ-004 AC2 / TASK-007)", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
    dirs.length = 0;
  });

  it("a file-backed DB keeps expenses and balances across a close/re-open", async () => {
    const dir = mkdtempSync(join(tmpdir(), "billsplit-"));
    dirs.push(dir);

    // First "run": add members + two expenses, then close the DB (a server shutdown).
    const db1 = openDb(dir, "app.db");
    const alice = addMember(db1, "Alice");
    const bob = addMember(db1, "Bob");
    addExpense(db1, {
      description: "dinner",
      amount_cents: 9000,
      payer_id: alice.id,
      participant_ids: [alice.id, bob.id],
    });
    addExpense(db1, {
      description: "taxi",
      amount_cents: 1500,
      payer_id: bob.id,
      participant_ids: [alice.id, bob.id],
    });
    db1.close();

    // Second "run": a fresh connection to the SAME file — the data is still there.
    const db2 = openDb(dir, "app.db");
    const app2 = createApp(db2);
    const expenses = await request(app2).get("/api/expenses");
    const balances = await request(app2).get("/api/balances");

    expect(expenses.status).toBe(200);
    expect(expenses.body).toHaveLength(2);
    const byName = new Map((balances.body as Array<{ name: string; balance_cents: number }>).map((b) => [b.name, b.balance_cents]));
    expect(byName.get("Alice")).toBe(3750);
    expect(byName.get("Bob")).toBe(-3750);
    db2.close();
  });
});

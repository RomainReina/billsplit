// TST-048 — REQ-102 (widened to GET /api/expenses): the expenses listing, which now carries each
// expense's per-participant shares (REQ-008 / DES-009), still answers within the p95 budget.
// p95 <= 300 ms over 20 warm sequential requests, single client, on a 1,000-expense seed.
// RVW-1509: measured against a FILE-backed SQLite (like the shipped app under DATA_DIR), not
// :memory:; the Environment block records the runtime (TASK-019's concern).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addExpense, addMember, openDb } from "../server/db";

const SEED_EXPENSES = 1000;
const REQUESTS = 20;
const P95_BUDGET_MS = 300;

const dir = mkdtempSync(join(tmpdir(), "billsplit-perf-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("TST-048 — GET /api/expenses (with shares) performance (REQ-102)", () => {
  it(`p95 <= ${P95_BUDGET_MS} ms over ${REQUESTS} warm requests on a ${SEED_EXPENSES}-expense file DB`, async () => {
    // Environment block (TASK-019): node version + storage engine, so the figure is interpretable.
    // eslint-disable-next-line no-console
    console.log(
      `TST-048 environment: node ${process.version} ${process.arch} · file-backed node:sqlite · in-process supertest`,
    );
    const db = openDb(dir, "perf.db"); // file-backed, mirrors DATA_DIR/app.db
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
    // 60 s timeout: a file-backed DB needs ~30 s to seed 1,000 rows (one fsync per insert) — the
    // seeding is setup, not the measured region (the 20 requests above).
  }, 60_000);
});

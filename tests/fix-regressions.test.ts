// Regression tests for the group-A review fixes on TASK-004.
// RVW-701 (error responses bypass the security headers), RVW-741 (the 100 KiB
// body bound is an implicit library default, not pinned), RVW-804 (the generic
// 4xx fallback is reachable in production via HTTP 415 and was declared
// "unreachable"). Traces: RVW-701, RVW-741, RVW-804.
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { addMember, openDb } from "../server/db";

function fresh() {
  const db = openDb(":memory:");
  return { db, app: createApp(db) };
}

describe("RVW-701 — error responses carry the security headers", () => {
  it("RVW-701 a malformed-JSON 400 still carries CSP, nosniff and Referrer-Policy", async () => {
    const { app } = fresh();
    // A malformed body makes body-parser call next(err): Express then skips every
    // NON-error middleware. That is precisely the path that used to lose the headers.
    const res = await request(app)
      .post("/api/expenses")
      .set("Content-Type", "application/json")
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.headers["content-security-policy"]).toBeTruthy();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
  });
});

describe("RVW-741 — the 100 KiB body bound is configured, not implicit", () => {
  it("RVW-741 pins both sides of the boundary (102 400 parsed, 102 401 → 413)", async () => {
    const { db, app } = fresh();
    const alice = addMember(db, "Alice");
    const prefix = `{"description":"`;
    const suffix = `","amount_cents":1,"payer_id":${alice.id},"participant_ids":[${alice.id}]}`;
    const fill = 102_400 - prefix.length - suffix.length;
    const atLimit = prefix + "a".repeat(fill) + suffix;
    const overLimit = prefix + "a".repeat(fill + 1) + suffix;

    // Guard: the fixture must actually be at the boundary, or the test proves nothing.
    expect(Buffer.byteLength(atLimit)).toBe(102_400);
    expect(Buffer.byteLength(overLimit)).toBe(102_401);

    const parsed = await request(app)
      .post("/api/expenses")
      .set("Content-Type", "application/json")
      .send(atLimit);
    // Parsed — the description exceeds 200 chars, so validation may answer 400.
    // What matters is that it is NOT rejected as too large.
    expect(parsed.status).not.toBe(413);

    const refused = await request(app)
      .post("/api/expenses")
      .set("Content-Type", "application/json")
      .send(overLimit);
    expect(refused.status).toBe(413);
    expect(refused.body).toEqual({ error: "request body too large" });
  });
});

describe("RVW-804 — an unsupported charset is a documented, fixed 415", () => {
  it("RVW-804 answers 415 with a fixed literal, not the generic fallback", async () => {
    const { app } = fresh();
    // body-parser's json() raises 415 `charset.unsupported` for a non-utf charset;
    // the [400,500) range guard passes the status through. This path is REACHABLE —
    // the previous "no public request path reaches it" claim was false.
    const res = await request(app)
      .post("/api/expenses")
      .set("Content-Type", "application/json; charset=iso-8859-1")
      .send('{"a":1}');

    expect(res.status).toBe(415);
    expect(res.body).toEqual({ error: "unsupported content type" });
  });
});

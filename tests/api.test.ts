// API tests: a fresh in-memory database for each test, no server to start.
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { openDb } from "../server/db";

let app: ReturnType<typeof createApp>;

beforeEach(() => {
  app = createApp(openDb(":memory:"));
});

describe("items API", () => {
  it("starts empty", async () => {
    const res = await request(app).get("/api/items");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("adds an item and lists it", async () => {
    const created = await request(app).post("/api/items").send({ title: "First item" });
    expect(created.status).toBe(201);
    expect(created.body.title).toBe("First item");
    const res = await request(app).get("/api/items");
    expect(res.body.map((i: { title: string }) => i.title)).toEqual(["First item"]);
  });

  it("refuses an empty title", async () => {
    const res = await request(app).post("/api/items").send({ title: "   " });
    expect(res.status).toBe(400);
  });
});

// TST-011 / TST-012 — REQ-005 members API (acceptance tests)
describe("members API (REQ-005)", () => {
  it("TST-011 starts empty and lists members", async () => {
    const res = await request(app).get("/api/members");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("TST-011 adds a member and lists it", async () => {
    const created = await request(app).post("/api/members").send({ name: "Alice" });
    expect(created.status).toBe(201);
    expect(created.body.name).toBe("Alice");
    const res = await request(app).get("/api/members");
    expect(res.body.map((m: { name: string }) => m.name)).toEqual(["Alice"]);
  });

  it("TST-012 refuses an empty name", async () => {
    const res = await request(app).post("/api/members").send({ name: "  " });
    expect(res.status).toBe(400);
  });

  it("TST-010 refuses a name longer than 60 characters and accepts exactly 60", async () => {
    expect((await request(app).post("/api/members").send({ name: "x".repeat(61) })).status).toBe(400);
    expect((await request(app).post("/api/members").send({ name: "x".repeat(60) })).status).toBe(201);
  });

  it("RVW-210 enforces the member cap (50 accepted, the 51st refused)", async () => {
    for (let i = 0; i < 50; i++) {
      await request(app).post("/api/members").send({ name: `m${i}` });
    }
    const overflow = await request(app).post("/api/members").send({ name: "overflow" });
    expect(overflow.status).toBe(409);
    expect((await request(app).get("/api/members")).body).toHaveLength(50);
  });

  it("RVW-214 sets the security headers", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["content-security-policy"]).toContain("default-src 'self'");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });
});

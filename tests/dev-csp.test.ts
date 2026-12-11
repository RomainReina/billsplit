// TST-061 (policy) — TASK-020 / RVW-1419: the dev server must render (its CSP permits the Vite
// inline preamble) while the PRODUCTION CSP is byte-for-byte unchanged. The header is set by
// createApp via the `dev` option (server/index.ts passes `dev: !production`).
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { openDb } from "../server/db";

// The exact production header (must not change) — the value shipped since sprint 1.
const PRODUCTION_CSP = "default-src 'self'; object-src 'none'; frame-ancestors 'none'";

describe("TST-061 — dev CSP vs production CSP (TASK-020 / RVW-1419)", () => {
  it("the dev CSP permits inline script/style; production is unchanged", async () => {
    const db = openDb(":memory:");
    const dev = createApp(db, { dev: true });
    const prod = createApp(db, { dev: false });

    const devRes = await request(dev).get("/api/health");
    const prodRes = await request(prod).get("/api/health");

    // Dev: Vite's React-refresh preamble is an inline script — it needs 'unsafe-inline'.
    expect(devRes.headers["content-security-policy"]).toContain("'unsafe-inline'");
    // Production: byte-identical to the shipped header — the fix must not loosen it.
    expect(prodRes.headers["content-security-policy"]).toBe(PRODUCTION_CSP);
  });
});

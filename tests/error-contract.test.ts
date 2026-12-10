// TASK-004 unit tests for the API error contract (REQ-006, DES-004, DES-005).
// TST-028, TST-029, TST-030, TST-031 — all "unit", not "integration": no public
// request path can produce their Given, so they use the DEC-014 seam.
//   * TST-028/029/031 call the exported error handler (server/app.ts) directly.
//   * TST-030 mocks the persistence module to inject a throw.
import request from "supertest";
import type { NextFunction, Request, Response } from "express";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

// DEC-014: replace only `addExpense`; keep the real `openDb` / `addMember` /
// `CapacityError` so `instanceof CapacityError` still matches inside the app.
vi.mock("../server/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../server/db")>();
  return { ...actual, addExpense: vi.fn() };
});

import { createApp, errorHandler } from "../server/app";
import { addExpense, addMember, CapacityError, openDb } from "../server/db";

const CANARY = "ZZCANARY9f3";

// Minimal fakes — the handler only reads req.method / req.path and writes via res.
function fakeReq(method = "POST", path = "/api/expenses") {
  return { method, path } as unknown as Request;
}
function fakeRes() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      res.body = payload;
      return res;
    },
  };
  return res as unknown as Response & { statusCode: number; body: unknown };
}
const noop = (() => {}) as NextFunction;

let errorSpy: MockInstance;
let warnSpy: MockInstance;

beforeEach(() => {
  // Silence (and capture) the handler's structured log for every test.
  // RVW-705 made the LEVEL discriminate — a client-caused 4xx now goes to warn and
  // only a server fault to error — so both streams are spied.
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("exported error handler (REQ-006, DES-004, DEC-014)", () => {
  it("TST-028 — a bare unexpected failure answers the canonical 500 with no stack, SQL or path", () => {
    const res = fakeRes();
    errorHandler(new Error("kaboom"), fakeReq(), res, noop);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: "internal error" });
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/kaboom|at |SELECT|FROM|\/home|\/app|\.ts:/);
  });

  it("TST-029 — the 4xx passthrough is bounded (5xx, 500 itself, non-integer, out-of-range → 500)", () => {
    const cases: { label: string; status: unknown }[] = [
      { label: "503", status: 503 },
      // RVW-783: **500 itself** must be here. Only an exact 500 distinguishes the
      // guard's `<` from a `<=`, because 503 fails closed either way — without this
      // case a `raw <= 500` guard passes the whole table (and would answer
      // `{"error":"request failed"}` instead of the canonical body).
      { label: "500 (the upper bound)", status: 500 },
      { label: '"400" (string)', status: "400" },
      { label: "399 (out of range)", status: 399 },
    ];
    for (const { label, status } of cases) {
      const res = fakeRes();
      const error = Object.assign(new Error(`ZZLEAK ${label}`), { status });
      errorHandler(error, fakeReq(), res, noop);

      expect(res.statusCode, label).toBe(500);
      expect(res.body, label).toEqual({ error: "internal error" });
      expect(JSON.stringify(res.body), label).not.toContain("ZZLEAK");
    }

    // RVW-783 (second half): a 4xx that is NOT 400/413/415 does pass through — the
    // generic branch must be exercised, or it is a code path with no coverage.
    const passthrough = fakeRes();
    errorHandler(Object.assign(new Error("nope"), { status: 409 }), fakeReq(), passthrough, noop);
    expect(passthrough.statusCode).toBe(409);
    expect(passthrough.body).toEqual({ error: "request failed" });
  });

  it("TST-031 — the error log carries only the fixed fields and no request body", () => {
    const res = fakeRes();
    // body-parser attaches the raw request body to its parse error (`err.body`).
    const error = Object.assign(new Error("invalid json"), {
      status: 400,
      body: JSON.stringify({ description: CANARY }),
    });
    errorHandler(error, fakeReq(), res, noop);

    expect(res.statusCode).toBe(400);
    // RVW-705: a client-caused 4xx must NOT reach the error stream.
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    const record = warnSpy.mock.calls[0][0] as Record<string, unknown>;
    expect(Object.keys(record).sort()).toEqual([
      "errorName",
      "method",
      "path",
      "status",
      "timestamp",
    ]);
    // The canary must appear in NEITHER stream (the log is where `err.body` would
    // leak; that is the whole point of the structured record).
    expect(JSON.stringify(warnSpy.mock.calls)).not.toContain(CANARY);
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain(CANARY);
  });
});

describe("the capacity sentinel is the only 400 (DES-005, DEC-012)", () => {
  it("TST-030 — a non-capacity throw from addExpense is 500; the typed CapacityError is 400", async () => {
    const db = openDb(":memory:");
    const alice = addMember(db, "Alice");
    const app = createApp(db);
    const body = {
      description: "rent",
      amount_cents: 9000,
      payer_id: alice.id,
      participant_ids: [alice.id],
    };

    vi.mocked(addExpense).mockImplementationOnce(() => {
      throw new Error("boom");
    });
    const boom = await request(app).post("/api/expenses").send(body);
    expect(boom.status).toBe(500);
    expect(boom.body).toEqual({ error: "internal error" });

    vi.mocked(addExpense).mockImplementationOnce(() => {
      throw new CapacityError("expense limit reached");
    });
    const full = await request(app).post("/api/expenses").send(body);
    expect(full.status).toBe(400);
    expect(full.body).toHaveProperty("error");
  });
});

describe("the handler survives its own failure (RVW-721, RVW-764)", () => {
  it("RVW-721 a throwing status getter still answers the canonical 500", () => {
    const res = fakeRes();
    // `resolveError` reads `error.status`, which invokes a getter if present, so a
    // throw there used to escape to Express's default handler. NOT reachable through
    // the public API — an input the API cannot produce is exactly what the DEC-014
    // unit seam exists for.
    const boom = Object.defineProperty(new Error("boom"), "status", {
      get() {
        throw new Error("getter threw");
      },
    });
    errorHandler(boom, fakeReq(), res, noop);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: "internal error" });
  });

  it("RVW-764 an already-sent response is delegated, not written to twice", () => {
    const res = fakeRes();
    (res as unknown as { headersSent: boolean }).headersSent = true;
    let delegated: unknown = null;
    const next = ((e: unknown) => {
      delegated = e;
    }) as NextFunction;

    errorHandler(new Error("late"), fakeReq(), res, next);

    // The response was NOT touched, and the error was handed back to Express —
    // calling res.status() here would throw inside the error handler.
    expect(res.statusCode).toBe(0);
    expect(res.body).toBeUndefined();
    expect(delegated).toBeInstanceOf(Error);
  });
});

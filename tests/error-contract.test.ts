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

beforeEach(() => {
  // Silence (and capture) the handler's structured log for every test.
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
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

  it("TST-029 — the 4xx passthrough is bounded (5xx / non-integer / out-of-range are 500)", () => {
    const cases: { label: string; status: unknown }[] = [
      { label: "503", status: 503 },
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
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const record = errorSpy.mock.calls[0][0] as Record<string, unknown>;
    expect(Object.keys(record).sort()).toEqual([
      "errorName",
      "method",
      "path",
      "status",
      "timestamp",
    ]);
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

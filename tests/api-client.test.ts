// TST-064 (unit) — src/api.ts is exercised for real (RVW-1407, TASK-023). App.test.tsx mocks
// `../src/api` wholesale, so the client layer never ran; these tests stub `global.fetch` and assert
// each function's URL, method and body, plus that errorMessage() surfaces the API's `{error}`.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addExpense,
  addMember,
  fetchBalances,
  fetchExpenses,
  fetchMembers,
  settleUp,
} from "../src/api";

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("TST-064 — the src/api.ts client (RVW-1407)", () => {
  it("fetchMembers GETs /api/members and returns the body", async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ id: 1, name: "Alice" }]));
    await expect(fetchMembers()).resolves.toEqual([{ id: 1, name: "Alice" }]);
    expect(fetchMock).toHaveBeenCalledWith("/api/members");
  });

  it("addMember POSTs /api/members with { name }", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 2, name: "Bob" }, 201));
    await addMember("Bob");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/members");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ name: "Bob" });
    expect(init.headers["Content-Type"]).toBe("application/json");
  });

  it("fetchExpenses GETs /api/expenses", async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    await fetchExpenses();
    expect(fetchMock).toHaveBeenCalledWith("/api/expenses");
  });

  it("addExpense POSTs /api/expenses with the expense body", async () => {
    const created = { id: 1, description: "d", amount_cents: 100, payer_id: 1, participant_ids: [1], created_at: "" };
    fetchMock.mockResolvedValue(jsonResponse(created, 201));
    const input = { description: "d", amount_cents: 100, payer_id: 1, participant_ids: [1] };
    await expect(addExpense(input)).resolves.toEqual(created);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/expenses");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual(input);
  });

  it("fetchBalances GETs /api/balances", async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    await fetchBalances();
    expect(fetchMock).toHaveBeenCalledWith("/api/balances");
  });

  it("settleUp GETs /api/settle-up", async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    await settleUp();
    expect(fetchMock).toHaveBeenCalledWith("/api/settle-up");
  });

  it("surfaces the API's { error } message on a refused call (REQ-006)", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "name must have 1 to 60 characters" }, 400));
    await expect(addMember("")).rejects.toThrow("name must have 1 to 60 characters");
  });

  it("falls back to a status-based message when the body is not JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error("not json");
      },
    } as unknown as Response);
    await expect(fetchMembers()).rejects.toThrow("GET /api/members: 500");
  });
});

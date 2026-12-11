// @vitest-environment jsdom
// Page tests for the first BillSplit page (TASK-008). The server calls are
// replaced by fakes (vi.mock of ../src/api), so these run without a server.
// TST-033 .. TST-038 — see docs/sprints/sprint-03/test-strategy.md.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";

// vi.mock is hoisted, so the fakes must be created with vi.hoisted.
const api = vi.hoisted(() => ({
  fetchMembers: vi.fn(),
  addMember: vi.fn(),
  fetchExpenses: vi.fn(),
  addExpense: vi.fn(),
  fetchBalances: vi.fn(),
  settleUp: vi.fn(), // TASK-024 / REQ-007 AC8 (sprint 6)
}));

vi.mock("../src/api", () => api);

function members(...names: string[]) {
  return names.map((name, index) => ({ id: index + 1, name }));
}

function section(name: string) {
  return within(screen.getByRole("region", { name }));
}

beforeEach(() => {
  vi.clearAllMocks();
  api.fetchMembers.mockResolvedValue(members("Alice", "Bob"));
  api.fetchExpenses.mockResolvedValue([
    {
      id: 1,
      description: "Dinner",
      amount_cents: 9000,
      payer_id: 1,
      participant_ids: [1, 2],
      created_at: "",
      shares: [
        { member_id: 1, share_cents: 4500 },
        { member_id: 2, share_cents: 4500 },
      ],
    },
  ]);
  api.fetchBalances.mockResolvedValue([
    { member_id: 1, name: "Alice", balance_cents: 5500 },
    { member_id: 2, name: "Bob", balance_cents: -2000 },
  ]);
  api.addMember.mockImplementation(async (name: string) => ({ id: 3, name }));
  api.addExpense.mockResolvedValue({
    id: 1,
    description: "Dinner",
    amount_cents: 1000,
    payer_id: 1,
    participant_ids: [1],
    created_at: "",
  });
});

afterEach(cleanup);

describe("App", () => {
  it("TST-033 renders the three sections and the current members", async () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Members" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Add expense" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Balances" })).toBeTruthy();
    expect(await section("Members").findByText("Alice")).toBeTruthy();
    expect(section("Members").getByText("Bob")).toBeTruthy();
  });

  it("TST-033 shows explicit empty states when there is no data", async () => {
    api.fetchMembers.mockResolvedValue([]);
    api.fetchBalances.mockResolvedValue([]);
    render(<App />);
    expect(await section("Members").findByText(/No members yet/)).toBeTruthy();
    expect(section("Balances").getByText(/No expenses yet/)).toBeTruthy();
  });

  it("TST-034 adds a member through the form and re-reads the list", async () => {
    render(<App />);
    await section("Members").findByText("Alice");
    api.fetchMembers.mockResolvedValue(members("Alice", "Bob", "Carol"));
    fireEvent.change(screen.getByLabelText("Add member"), { target: { value: "Carol" } });
    fireEvent.click(screen.getByRole("button", { name: "Add member" }));
    await waitFor(() => expect(api.addMember).toHaveBeenCalledWith("Carol"));
    expect(await section("Members").findByText("Carol")).toBeTruthy();
  });

  it("TST-035 adds an expense and re-reads the balances", async () => {
    render(<App />);
    await section("Members").findByText("Alice");
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Dinner" } });
    fireEvent.change(screen.getByLabelText("Amount (euros)"), { target: { value: "10.00" } });
    fireEvent.click(section("Add expense").getByLabelText("Alice")); // participant checkbox
    fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
    await waitFor(() =>
      expect(api.addExpense).toHaveBeenCalledWith({
        description: "Dinner",
        amount_cents: 1000,
        payer_id: 1,
        participant_ids: [1],
      }),
    );
    await waitFor(() => expect(api.fetchBalances).toHaveBeenCalledTimes(2));
  });

  it("TST-036 shows each member's net balance and their sum (sums to 0.00)", async () => {
    api.fetchBalances.mockResolvedValue([
      { member_id: 1, name: "Alice", balance_cents: 6000 },
      { member_id: 2, name: "Bob", balance_cents: -3000 },
      { member_id: 3, name: "Carol", balance_cents: -3000 },
    ]);
    render(<App />);
    expect(await section("Balances").findByText("60.00")).toBeTruthy();
    expect(section("Balances").getAllByText("-30.00")).toHaveLength(2);
    expect(section("Balances").getByText(/Sum: 0\.00/)).toBeTruthy();
  });

  it("TST-036 shows 0.00 per member when there are no expenses", async () => {
    api.fetchBalances.mockResolvedValue([
      { member_id: 1, name: "Alice", balance_cents: 0 },
      { member_id: 2, name: "Bob", balance_cents: 0 },
    ]);
    render(<App />);
    expect(await section("Balances").findAllByText("0.00")).toHaveLength(2);
    expect(section("Balances").getByText(/Sum: 0\.00/)).toBeTruthy();
  });

  it("TST-037 shows the API's message on a refused submission and does not crash", async () => {
    api.addMember.mockRejectedValue(new Error("name must have 1 to 60 characters"));
    render(<App />);
    await section("Members").findByText("Alice");
    fireEvent.change(screen.getByLabelText("Add member"), { target: { value: "Carol" } });
    fireEvent.click(screen.getByRole("button", { name: "Add member" }));
    const alert = await screen.findByRole("alert");
    // RVW-1408/1411: the REAL API literal is exercised, and shown to the user as a friendly sentence.
    expect(alert.textContent).toContain("Enter a name of 1 to 60 characters.");
    expect(screen.getByRole("heading", { name: "Members" })).toBeTruthy();
  });

  it("TST-046 renders one line per participant with their share", async () => {
    api.fetchMembers.mockResolvedValue([
      { id: 1, name: "Alice" },
      { id: 2, name: "Bob" },
      { id: 3, name: "Carol" },
    ]);
    api.fetchExpenses.mockResolvedValue([
      {
        id: 1,
        description: "meal",
        amount_cents: 5000,
        payer_id: 1,
        participant_ids: [1, 2, 3],
        created_at: "",
        shares: [
          { member_id: 1, share_cents: 1667 },
          { member_id: 2, share_cents: 1667 },
          { member_id: 3, share_cents: 1666 },
        ],
      },
    ]);
    render(<App />);
    const expenses = section("Expenses");
    await expenses.findByText(/meal/);
    // RVW-1513: scope to the nested shares list, so the assertion fails if the per-participant
    // lines break (the outer <li>'s concatenated text would otherwise satisfy it).
    const sharesList = expenses.getByRole("list", { name: /Shares of meal/ });
    const lines = within(sharesList)
      .getAllByRole("listitem")
      .map((li) => li.textContent?.trim() ?? "");
    expect(lines).toEqual(["Alice 16.67", "Bob 16.67", "Carol 16.66"]);
  });

  it("TST-041 lists the expenses with payer and participants", async () => {
    render(<App />);
    const list = await section("Expenses").findByText(/Dinner/);
    expect(list.textContent).toContain("90.00");
    expect(list.textContent).toContain("paid by Alice");
    expect(list.textContent).toContain("Alice, Bob");
  });

  it("TST-038 renders a script-bearing name as text, not HTML", async () => {
    const name = "<script>alert(1)</script>";
    api.fetchMembers.mockResolvedValue([{ id: 1, name }]);
    api.fetchBalances.mockResolvedValue([{ member_id: 1, name, balance_cents: 0 }]);
    const { container } = render(<App />);
    expect(await section("Members").findByText(name)).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
  });

  it("TST-065 shows a loading status before the first read settles (RVW-1410)", async () => {
    // hold the first read open so the loading state is observable
    let resolveMembers!: (value: unknown) => void;
    api.fetchMembers.mockReturnValue(new Promise((r) => (resolveMembers = r)));
    render(<App />);
    expect(screen.getByRole("status").textContent).toContain("Loading");
    // and no misleading "No members yet" while loading
    expect(screen.queryByText(/No members yet/)).toBeNull();
    resolveMembers([{ id: 1, name: "Alice" }]);
    expect(await section("Members").findByText("Alice")).toBeTruthy();
  });

  it("TST-066 validates the expense form before calling the server (RVW-1412)", async () => {
    render(<App />);
    await section("Members").findByText("Alice");
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Lunch" } });
    fireEvent.change(screen.getByLabelText("Amount (euros)"), { target: { value: "10.00" } });
    // no participant selected
    fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(await screen.findByText(/Choose at least one participant/)).toBeTruthy();
    expect(api.addExpense).not.toHaveBeenCalled();
  });
});

// TASK-024 / REQ-007 AC8 (sprint 6) — the Settle-up section: a button that reveals the payments.
describe("Settle-up section (REQ-007 AC8)", () => {
  it("TST-058 the button reveals one line per payment, in the endpoint's order", async () => {
    api.fetchMembers.mockResolvedValue(members("Alice", "Bob", "Carol"));
    api.settleUp.mockResolvedValue([
      { from_member_id: 2, to_member_id: 1, amount_cents: 2000 },
      { from_member_id: 3, to_member_id: 1, amount_cents: 3500 },
    ]);
    render(<App />);
    const settle = section("Settle-up");
    fireEvent.click(await settle.findByRole("button", { name: /Show settle-up/i }));
    await waitFor(() => expect(api.settleUp).toHaveBeenCalled());
    const list = await settle.findByRole("list", { name: /settle-up payments/i });
    const lines = within(list)
      .getAllByRole("listitem")
      .map((li) => li.textContent?.trim() ?? "");
    expect(lines).toEqual(["Bob → Alice 20.00", "Carol → Alice 35.00"]);
  });

  it("TST-059 shows an explicit empty state when nothing is owed", async () => {
    api.settleUp.mockResolvedValue([]);
    render(<App />);
    const settle = section("Settle-up");
    fireEvent.click(await settle.findByRole("button", { name: /Show settle-up/i }));
    expect(await settle.findByText(/Nothing to settle up\./)).toBeTruthy();
  });

  it("TST-060 shows a settle-up API error without crashing", async () => {
    api.settleUp.mockRejectedValue(new Error("internal error"));
    render(<App />);
    const settle = section("Settle-up");
    fireEvent.click(await settle.findByRole("button", { name: /Show settle-up/i }));
    const alert = await settle.findByRole("alert");
    expect(alert.textContent).toContain("Something went wrong on the server");
    expect(screen.getByRole("heading", { name: "Members" })).toBeTruthy();
  });
});

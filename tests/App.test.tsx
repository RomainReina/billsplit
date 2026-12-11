// @vitest-environment jsdom
// Page test for the sprint-3 PREVIEW shell (TASK-008).
// The shell renders placeholder data and does not call src/api.ts yet, so no
// mock is needed. PRODUCE rewires the page to src/api.ts and this test grows
// the real add-member / add-expense assertions (TESTS wires the TST ids).
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../src/App";

afterEach(cleanup);

describe("App (preview shell)", () => {
  it("renders the three sections of the page", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Members" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Add expense" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Balances" })).toBeTruthy();
  });

  it("shows placeholder members and balances", () => {
    render(<App />);
    expect(screen.getByText("Alice")).toBeTruthy();
    expect(screen.getByText(/Carol: -35\.00/)).toBeTruthy();
  });
});

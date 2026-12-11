// TST-063 (policy) — REQ-009 AC1/AC2 (TASK-009): the README states the pitch, how to run, the live
// address and the known limits, and carries a 5-7 min demo script. A static content check (no network:
// REQ-009 AC3, the live address answering 200, is verified by the deploy itself).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const readme = readFileSync("README.md", "utf8");

describe("TST-063 — the README is complete (REQ-009 AC1/AC2)", () => {
  it("states the pitch, how to run, the live address and the known limits", () => {
    expect(readme).toMatch(/# BillSplit/); // the pitch (project title + one-liner)
    expect(readme).toMatch(/## Run it/); // how to run
    expect(readme).toMatch(/npm run dev/); // dev command
    expect(readme).toMatch(/npm start/); // production command
    expect(readme).toMatch(/## Live/); // the live-address section
    // a deployed URL, or an explicit "pending deploy" marker
    expect(readme).toMatch(/https:\/\/[a-z0-9.-]+\.gse\.streamtex\.org|pending/i);
    expect(readme).toMatch(/## Known limits/); // the known limits
  });

  it("carries a 5-7 minute demo script with at least five ordered steps", () => {
    expect(readme).toMatch(/## Demo script \(5[–-]7 minutes\)/);
    const steps = readme.match(/\n[0-9]\.\s/g)?.length ?? 0;
    expect(steps).toBeGreaterThanOrEqual(5);
  });
});

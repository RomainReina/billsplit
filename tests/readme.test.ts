// TST-063 (policy) — REQ-009 AC1/AC2 (TASK-009). A static content check, tightened at the sprint-7
// review (RVW-1802/1809): the Live address must be a REAL, RECORDED, HEALTHY deployment (not any
// *.gse.streamtex.org string, not the word "pending"), and the demo-step count is scoped to the
// demo section and anchored to the five capabilities.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const readme = readFileSync("README.md", "utf8");
const deploy = JSON.parse(readFileSync(".gse/deploy.json", "utf8")) as {
  applications?: Array<{ name?: string; url?: string; status?: string; deploy_user?: string }>;
};

describe("TST-063 — the README is complete (REQ-009 AC1/AC2)", () => {
  it("states the pitch, how to run (dev + production) and the known limits", () => {
    expect(readme).toMatch(/# BillSplit/); // the pitch (title + one-liner)
    expect(readme).toMatch(/## Run it/); // how to run
    expect(readme).toMatch(/npm run dev/); // dev command
    expect(readme).toMatch(/NODE_ENV=production npm start/); // production command (RVW-1805)
    expect(readme).toMatch(/## Known limits/); // the known limits
  });

  it("the Live address is a real, recorded, healthy deployment (RVW-1802)", () => {
    // a real URL under the ## Live heading — NOT "pending", NOT an arbitrary host
    const live = readme.match(/## Live\n+\*\*(https:\/\/[^*\s]+)\*\*/)?.[1] ?? "";
    expect(live).toMatch(/^https:\/\/[a-z0-9.-]+\.gse\.streamtex\.org$/);
    const app = (deploy.applications ?? []).find((a) => a.url === live);
    expect(app, `the README Live URL ${live} must match a recorded deployment`).toBeTruthy();
    expect(app?.status).toBe("healthy");
  });

  it("carries a 5-7 minute demo script, scoped and anchored (RVW-1809)", () => {
    const section = readme.match(/## Demo script \(5[–-]7 minutes\)\n([\s\S]*?)(?=\n## |$)/)?.[1] ?? "";
    expect(section).not.toBe("");
    const steps = section.match(/^[0-9]\.\s/gm) ?? [];
    expect(steps.length).toBeGreaterThanOrEqual(5);
    // the five capabilities, in the REQ-009 AC2 order
    for (const keyword of ["Members", "Add expense", "Expenses", "Balances", "Settle-up"]) {
      expect(section).toContain(keyword);
    }
  });
});

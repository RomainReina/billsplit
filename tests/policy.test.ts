// Policy tests (structural rules, static analysis — no runtime). RVW-218: TST-019/020/021.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(full)) out.push(full);
  }
  return out;
}

describe("policy", () => {
  it("TST-020 — no runtime import of node:sqlite outside server/db.ts", () => {
    const offenders = [...walk("server"), ...walk("src")].filter((f) => {
      if (f.endsWith("server/db.ts") || f.endsWith("db.ts")) return false;
      const text = readFileSync(f, "utf8");
      // runtime import (not `import type`)
      return /^\s*import\s+(?!type\b)[^;]*from\s+["']node:sqlite["']/m.test(text);
    });
    expect(offenders).toEqual([]);
  });

  it("TST-021 — ledger fields are rendered as text (no dangerouslySetInnerHTML in src)", () => {
    const offenders = walk("src").filter((f) => readFileSync(f, "utf8").includes("dangerouslySetInnerHTML"));
    expect(offenders).toEqual([]);
  });

  it("TST-039 — the page reaches the server only through src/api.ts (DES-007)", () => {
    const offenders = walk("src").filter((f) => {
      if (f.endsWith("src/api.ts") || f.endsWith("api.ts")) return false;
      const text = readFileSync(f, "utf8");
      return /\b(fetch|XMLHttpRequest|axios)\s*\(/.test(text) || /from\s+["']axios["']/.test(text);
    });
    expect(offenders).toEqual([]);
  });

  it("TST-047 — the page reads the server's shares and computes no money itself (REQ-008)", () => {
    // Positive: the page must render the server-provided shares (not derive them).
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toContain("expense.shares");
    // Negative: no largest-remainder fingerprint (a floor-quotient or a modulo) in the page.
    // The euro<->cent display helpers use *100 and /100 toFixed, which this does not flag.
    const offenders = walk("src").filter((f) => {
      if (f.endsWith("api.ts")) return false;
      const text = readFileSync(f, "utf8");
      return /Math\.floor\s*\(/.test(text) || /\b[a-zA-Z_][\w.]*\s*%\s*[a-zA-Z0-9_(]/.test(text);
    });
    expect(offenders).toEqual([]);
  });

  it("TST-020b — server/balances.ts is a pure domain module: no runtime import at all", () => {
    // RVW-962 / RVW-902: the module header claims balances.ts is "a pure domain module — no
    // Express and no SQL", but nothing enforced it. TST-020 above only greps for a runtime
    // `node:sqlite` import, so a balances.ts that imported the persistence layer (or Express) and
    // called into it — e.g. `db.prepare(...)` — would still have passed. This asserts the boundary
    // the header actually claims: balances.ts may carry TYPE-only imports; every value it uses
    // arrives as a parameter. It is the fix for "the claim is enforced by nothing".
    const text = readFileSync("server/balances.ts", "utf8");
    const runtimeImports = text.match(/^\s*import\s+(?!type\b)[^;]*from\s+["'][^"']+["']/gm) ?? [];
    expect(runtimeImports).toEqual([]);
    expect(text).not.toMatch(/\brequire\s*\(/);
    expect(text).not.toMatch(/from\s+["']express["']/);
    expect(text).not.toMatch(/from\s+["']node:sqlite["']/);
  });

  it("TST-019 — money is integer cents (validation enforces Number.isInteger)", () => {
    const text = readFileSync("server/validation.ts", "utf8");
    expect(text).toContain("Number.isInteger");
    expect(text).not.toMatch(/parseFloat|toFixed/);
  });
});

// The JSON API. Add a route: one more app.get / app.post here, with its test in tests/api.test.ts.
import express from "express";
import type { DatabaseSync } from "node:sqlite";
import { computeBalances } from "./balances.js";
import {
  addItem,
  addMember,
  countMembers,
  listExpenses,
  listItems,
  listMembers,
  MAX_MEMBERS,
} from "./db.js";

const CSP = "default-src 'self'; object-src 'none'; frame-ancestors 'none'";

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json());

  // Security headers (design §Security Notes M1/M5).
  app.use((_req, res, next) => {
    res.setHeader("Content-Security-Policy", CSP);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/items", (_req, res) => {
    res.json(listItems(db));
  });

  app.post("/api/items", (req, res) => {
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    if (title.length === 0 || title.length > 200) {
      res.status(400).json({ error: "title must have 1 to 200 characters" });
      return;
    }
    res.status(201).json(addItem(db, title));
  });

  app.get("/api/members", (_req, res) => {
    res.json(listMembers(db));
  });

  app.post("/api/members", (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (name.length === 0 || name.length > 60) {
      res.status(400).json({ error: "name must have 1 to 60 characters" });
      return;
    }
    // Bounded row cap (DEC-005): refuses growth beyond the documented limit.
    if (countMembers(db) >= MAX_MEMBERS) {
      res.status(409).json({ error: `member limit of ${MAX_MEMBERS} reached` });
      return;
    }
    res.status(201).json(addMember(db, name));
  });

  // Balances API (design §Interface Contracts): derived on read from the ledger; the balances sum
  // to exactly 0 for a valid ledger — every referenced member exists (RVW-1004; see server/balances.ts).
  app.get("/api/balances", (_req, res) => {
    res.json(computeBalances(listMembers(db), listExpenses(db)));
  });

  // Uniform error contract (DES-003 / M6): log server-side, never leak internals.
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(error);
    res.status(500).json({ error: "internal error" });
  });

  return app;
}

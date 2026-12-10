// The JSON API. Add a route: one more app.get / app.post here, with its test in tests/api.test.ts.
import express from "express";
import type { NextFunction, Request, Response } from "express";
import type { DatabaseSync } from "node:sqlite";
import {
  addExpense,
  addItem,
  addMember,
  CapacityError,
  countMembers,
  listExpenses,
  listItems,
  listMembers,
  MAX_EXPENSES,
  MAX_MEMBERS,
} from "./db.js";
import { validateExpense } from "./validation.js";

const CSP = "default-src 'self'; object-src 'none'; frame-ancestors 'none'";

// DES-004: every client-visible path answers with a FIXED literal — the passthrough
// carries the STATUS only, never the upstream message (body-parser embeds a fragment
// of the offending input in `err.message`, so echoing it would reflect raw bytes).
const INVALID_JSON_BODY = "invalid JSON body";
const REQUEST_BODY_TOO_LARGE = "request body too large";
const UNSUPPORTED_CONTENT_TYPE = "unsupported content type";
const INTERNAL_ERROR = "internal error";
const REQUEST_FAILED = "request failed";

// Uniform error contract (DES-003 / DES-004 / M6). Exported so the tests that need
// a fabricated error can invoke it directly (DEC-014) — additive only.
// (RVW-804 later showed a public path DOES reach the generic fallback: the earlier
// "tests that no public request path can reach" wording was wrong.)
export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const { status, message } = resolveError(error);
  // Minimal structured record: never the raw error object, never `err.body` —
  // body-parser attaches up to 100 KB of attacker-supplied content there (M6).
  console.error({
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    status,
    errorName: error instanceof Error ? error.name : typeof error,
  });
  res.status(status).json({ error: message });
}

function resolveError(error: unknown): { status: number; message: string } {
  // DES-005: ONLY the typed capacity sentinel is a known refusal -> 400. Every
  // other throw stays unexpected (500), whatever status-like field it carries.
  if (error instanceof CapacityError) {
    return { status: 400, message: `expense limit of ${MAX_EXPENSES} reached` };
  }
  // DES-004 range guard: pass through ONLY an integer status in [400, 500) —
  // fail closed on a 5xx-typed, non-integer or out-of-range status.
  const raw = (error as { status?: unknown } | null | undefined)?.status;
  if (typeof raw === "number" && Number.isInteger(raw) && raw >= 400 && raw < 500) {
    return { status: raw, message: messageForStatus(raw) };
  }
  return { status: 500, message: INTERNAL_ERROR };
}

function messageForStatus(status: number): string {
  if (status === 413) return REQUEST_BODY_TOO_LARGE;
  if (status === 400) return INVALID_JSON_BODY;
  // REACHABLE, not hypothetical (RVW-804): body-parser's json() raises 415
  // `charset.unsupported` for a non-utf charset (e.g. `charset=iso-8859-1`), and
  // the [400,500) range guard passes the status through. Pinned by
  // tests/fix-regressions.test.ts.
  if (status === 415) return UNSUPPORTED_CONTENT_TYPE;
  return REQUEST_FAILED;
}

export function createApp(db: DatabaseSync) {
  const app = express();

  // Security headers (design §Security Notes M1/M5) — registered BEFORE the body
  // parser. A parse failure calls next(err), which SKIPS every non-error
  // middleware, so the 400/413/415 responses would otherwise ship without these
  // headers (RVW-701). Now every response, success or error, carries them.
  app.use((_req, res, next) => {
    res.setHeader("Content-Security-Policy", CSP);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  // The 100 KiB bound is PINNED, not inherited from body-parser's implicit default
  // (RVW-741): REQ-006 AC2 calls it "the configured limit", and an implicit default
  // could move under a dependency upgrade without any test failing.
  app.use(express.json({ limit: "100kb" }));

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

  app.get("/api/expenses", (_req, res) => {
    res.json(listExpenses(db));
  });

  app.post("/api/expenses", (req, res) => {
    // Validation stays at the API boundary (DES-003): pure, no DB access.
    const memberIds = new Set(listMembers(db).map((m) => m.id));
    const result = validateExpense(req.body, memberIds);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    // The cap is enforced inside addExpense (DES-005, one transaction). A capacity
    // refusal arrives as a typed CapacityError -> 400 via the error handler below;
    // any other throw reaches it as an ordinary failure -> 500.
    res.status(201).json(addExpense(db, result.value));
  });

  // Uniform error contract (DES-003 / DES-004 / M6): bounded 4xx passthrough,
  // fixed literals, minimal structured logging — never leaks internals.
  app.use(errorHandler);

  return app;
}

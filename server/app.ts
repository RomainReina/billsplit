// The JSON API. Add a route: one more app.get / app.post here, with its test in tests/api.test.ts.
import express from "express";
import type { NextFunction, Request, Response } from "express";
import type { DatabaseSync } from "node:sqlite";
import { computeBalances, splitExpense, type Share } from "./balances.js";
import { settleUp } from "./settle-up.js";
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
  type Expense,
} from "./db.js";
import { validateExpense } from "./validation.js";

const CSP = "default-src 'self'; object-src 'none'; frame-ancestors 'none'";
// TASK-020 / RVW-1419: `npm run dev` renders blank because Vite's dev server injects an INLINE
// preamble (React refresh) that the strict production CSP above blocks. Dev needs 'unsafe-inline'
// for script+style; PRODUCTION keeps the strict header UNCHANGED (asserted by TST-061).
const CSP_DEV =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'";

// DES-009 / DEC-021 (REQ-008): the wire shape of GET /api/expenses — each expense with its
// per-participant shares. Named once here rather than assembled inline at the route (RVW-1507).
type ExpenseWithShares = Expense & { shares: Share[] };
function withShares(expense: Expense): ExpenseWithShares {
  return { ...expense, shares: splitExpense(expense.amount_cents, expense.participant_ids) };
}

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
  // RVW-764: if the response has already begun, delegate to Express instead of
  // calling res.status() — which would throw INSIDE the error handler. That is the
  // same double fault DES-004 hardened against for the status guard.
  if (res.headersSent) {
    _next(error);
    return;
  }
  try {
    const { status, message } = resolveError(error);
    // Minimal structured record: never the raw error object, never `err.body` —
    // body-parser attaches up to 100 KB of attacker-supplied content there (M6).
    const record = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      status,
      errorName: error instanceof Error ? error.name : typeof error,
    };
    // RVW-705: a client-caused 4xx is not a server fault. Keeping them out of the
    // ERROR stream matters more than usual here — the API is public (DEC-004), so a
    // client can generate these indefinitely and must not be able to fill the log
    // at error severity while burying genuine server faults.
    if (status >= 500) {
      console.error(record);
    } else {
      console.warn(record);
    }
    res.status(status).json({ error: message });
  } catch {
    // RVW-721: reading `error.status` can itself throw (a throwing getter, a
    // revoked Proxy). The fixed literal must survive even that.
    if (!res.headersSent) {
      res.status(500).json({ error: INTERNAL_ERROR });
    }
  }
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
  // RVW-706, accepted KNOWINGLY and documented rather than mapped: body-parser also
  // raises 400 for `request.aborted` (a client that disconnects mid-upload), so this
  // literal is imprecise for that case. Left as-is on purpose — a client that aborted
  // the request never reads the response, so the mislabel is unobservable to the only
  // party it could mislead. Mapping it would add a literal and a branch for no
  // observable gain.
  if (status === 400) return INVALID_JSON_BODY;
  // REACHABLE, not hypothetical (RVW-804): body-parser's json() raises 415
  // `charset.unsupported` for a non-utf charset (e.g. `charset=iso-8859-1`), and
  // the [400,500) range guard passes the status through. Pinned by
  // tests/fix-regressions.test.ts.
  if (status === 415) return UNSUPPORTED_CONTENT_TYPE;
  return REQUEST_FAILED;
}

export function createApp(db: DatabaseSync, options: { dev?: boolean } = {}) {
  const app = express();
  // TASK-020 / RVW-1419: `dev: true` (the Vite dev server) relaxes the CSP so the inline preamble
  // renders; the default (and production) keeps the strict header. See server/index.ts.
  const csp = options.dev ? CSP_DEV : CSP;

  // Security headers (design §Security Notes M1/M5) — registered BEFORE the body
  // parser. A parse failure calls next(err), which SKIPS every non-error
  // middleware, so the 400/413/415 responses would otherwise ship without these
  // headers (RVW-701). Now every response, success or error, carries them.
  app.use((_req, res, next) => {
    res.setHeader("Content-Security-Policy", csp);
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
    // DES-009 / DEC-021 (REQ-008): each expense carries its per-participant shares.
    res.json(listExpenses(db).map(withShares));
  });

  // Balances API (design §Interface Contracts): derived on read from the ledger; the balances sum
  // to exactly 0 for a valid ledger — every referenced member exists (RVW-1004; see server/balances.ts).
  app.get("/api/balances", (_req, res) => {
    res.json(computeBalances(listMembers(db), listExpenses(db)));
  });

  // Settle-up API (DES-010 / DEC-023 / DEC-024, REQ-003): the transfers that clear the balances —
  // the exact minimum when <= 8 non-zero balances, a bounded greedy fallback beyond. Deterministic
  // order (from_member_id, to_member_id). An unexpected throw reaches the shared handler -> 500.
  app.get("/api/settle-up", (_req, res) => {
    res.json(settleUp(computeBalances(listMembers(db), listExpenses(db))));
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

// The database: one SQLite file, $DATA_DIR/$DB_FILE (default app.db; /data on the server, ./data on your laptop).
// node:sqlite is built into Node (requires Node >= 22.13): no native module, it runs on ARM64 as is.
import { chmodSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Bounded row caps (DEC-005 / design §Security Notes) — the interim mitigation for the unauthenticated DoS risk.
export const MAX_MEMBERS = 50;
export const MAX_EXPENSES = 5_000;

export type Item = { id: number; title: string; created_at: string };
export type Member = { id: number; name: string };

export type Expense = {
  id: number;
  description: string;
  amount_cents: number;
  payer_id: number;
  participant_ids: number[];
  created_at: string;
};

export type NewExpense = {
  description: string;
  amount_cents: number;
  payer_id: number;
  participant_ids: number[];
};

// DES-005 / DEC-012: the typed sentinel for a capacity refusal. The API maps ONLY
// this type to 400 {error}; every other throw (SQLITE_BUSY, SQLITE_FULL, FK/CHECK,
// programming error) stays an unexpected failure -> canonical 500 (DES-004).
export class CapacityError extends Error {
  // RVW-703/762: the sentinel carries the TYPE only. Its message is never read by the
  // API layer (DES-004: status only, never the upstream message), so passing one is
  // dead code — and it was a second source of truth for the client-visible capacity
  // literal, which belongs to the API layer alone (see resolveError in app.ts).
  constructor(message = "expense limit reached (sentinel; not client-facing)") {
    super(message);
    this.name = "CapacityError";
  }
}

// Pass ":memory:" in the tests: a fresh, empty database each time.
export function openDb(dataDir: string, dbFile = "app.db"): DatabaseSync {
  let file = ":memory:";
  if (dataDir !== ":memory:") {
    mkdirSync(dataDir, { recursive: true, mode: 0o700 });
    file = join(dataDir, dbFile);
  }
  const db = new DatabaseSync(file);
  if (file !== ":memory:") {
    // Restrictive permissions on the shared /data volume (DES-002).
    try {
      chmodSync(file, 0o600);
    } catch {
      /* best effort: some filesystems cannot chmod */
    }
  }
  db.exec("PRAGMA foreign_keys = ON");
  // DES-005 hardening: a contended write waits briefly instead of failing with
  // SQLITE_BUSY, so two near-simultaneous appends both succeed (REQ-004 AC3).
  db.exec("PRAGMA busy_timeout = 5000");
  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS members (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      description  TEXT NOT NULL CHECK (length(description) BETWEEN 1 AND 200),
      amount_cents INTEGER NOT NULL CHECK (amount_cents BETWEEN 1 AND 100000000),
      payer_id     INTEGER NOT NULL REFERENCES members(id),
      created_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS expense_participants (
      expense_id INTEGER NOT NULL REFERENCES expenses(id),
      member_id  INTEGER NOT NULL REFERENCES members(id),
      PRIMARY KEY (expense_id, member_id)
    )
  `);
  return db;
}

export function listItems(db: DatabaseSync): Item[] {
  return db.prepare("SELECT id, title, created_at FROM items ORDER BY id").all() as Item[];
}

export function addItem(db: DatabaseSync, title: string): Item {
  return db
    .prepare("INSERT INTO items (title) VALUES (?) RETURNING id, title, created_at")
    .get(title) as Item;
}

export function listMembers(db: DatabaseSync): Member[] {
  return db.prepare("SELECT id, name FROM members ORDER BY id").all() as Member[];
}

export function countMembers(db: DatabaseSync): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM members").get() as { n: number }).n;
}

// RVW-704: node:sqlite has no statement cache, so every prepare() re-compiles the
// SQL. These caches are per connection (WeakMap, so a closed DatabaseSync can still
// be collected) — the count is shared with countExpenses, keeping ONE definition of
// "how many expenses" (RVW-763).
const countStmt = new WeakMap<DatabaseSync, ReturnType<DatabaseSync["prepare"]>>();
const insertExpenseStmt = new WeakMap<DatabaseSync, ReturnType<DatabaseSync["prepare"]>>();
const insertParticipantStmt = new WeakMap<DatabaseSync, ReturnType<DatabaseSync["prepare"]>>();

function cached<T extends object>(
  cache: WeakMap<DatabaseSync, ReturnType<DatabaseSync["prepare"]>>,
  db: DatabaseSync,
  sql: string,
): ReturnType<DatabaseSync["prepare"]> {
  let stmt = cache.get(db);
  if (!stmt) {
    stmt = db.prepare(sql);
    cache.set(db, stmt);
  }
  return stmt as ReturnType<DatabaseSync["prepare"]> & T;
}

export function countExpenses(db: DatabaseSync): number {
  // RVW-763: the single definition of "how many expenses" — addExpense calls THIS,
  // inside its transaction, instead of re-implementing the COUNT(*) inline.
  return (cached(countStmt, db, "SELECT COUNT(*) AS n FROM expenses").get() as { n: number }).n;
}

export function addMember(db: DatabaseSync, name: string): Member {
  return db
    .prepare("INSERT INTO members (name) VALUES (?) RETURNING id, name")
    .get(name) as Member;
}

export function addExpense(db: DatabaseSync, expense: NewExpense): Expense {
  // Normalise participant order (by member id) so create and list agree (DEC-001 join order).
  const participantIds = [...expense.participant_ids].sort((a, b) => a - b);
  // DES-005 / DEC-012: the cap is a persistence concern, enforced inside the SAME
  // write transaction as the insert. BEGIN IMMEDIATE takes the write lock up front,
  // so count-then-insert is atomic — the store can never exceed MAX_EXPENSES, even
  // under a later async API or a second writer on the same file.
  db.exec("BEGIN IMMEDIATE");
  try {
    // RVW-763: ONE definition of the count — the shared helper, inside the transaction.
    if (countExpenses(db) >= MAX_EXPENSES) {
      // RVW-703: the sentinel carries the type only; the client-facing literal is
      // composed by the API layer (app.ts resolveError).
      throw new CapacityError();
    }
    const row = cached(
      insertExpenseStmt,
      db,
      "INSERT INTO expenses (description, amount_cents, payer_id) VALUES (?, ?, ?) RETURNING id, description, amount_cents, payer_id, created_at",
    ).get(expense.description, expense.amount_cents, expense.payer_id) as Omit<
      Expense,
      "participant_ids"
    >;
    const insertParticipant = cached(
      insertParticipantStmt,
      db,
      "INSERT INTO expense_participants (expense_id, member_id) VALUES (?, ?)",
    );
    for (const memberId of participantIds) {
      insertParticipant.run(row.id, memberId);
    }
    db.exec("COMMIT");
    return { ...row, participant_ids: participantIds };
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* no active transaction: keep the original error */
    }
    throw error;
  }
}

export function listExpenses(db: DatabaseSync): Expense[] {
  // Single query (LEFT JOIN) instead of 1 + N (RVW-216); grouped in memory.
  const rows = db
    .prepare(
      `SELECT e.id, e.description, e.amount_cents, e.payer_id, e.created_at, ep.member_id
       FROM expenses e
       LEFT JOIN expense_participants ep ON ep.expense_id = e.id
       ORDER BY e.id, ep.member_id`,
    )
    .all() as {
    id: number;
    description: string;
    amount_cents: number;
    payer_id: number;
    created_at: string;
    member_id: number | null;
  }[];
  const byId = new Map<number, Expense>();
  for (const r of rows) {
    let expense = byId.get(r.id);
    if (!expense) {
      expense = {
        id: r.id,
        description: r.description,
        amount_cents: r.amount_cents,
        payer_id: r.payer_id,
        created_at: r.created_at,
        participant_ids: [],
      };
      byId.set(r.id, expense);
    }
    if (r.member_id !== null) expense.participant_ids.push(r.member_id);
  }
  return [...byId.values()];
}

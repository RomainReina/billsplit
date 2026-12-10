// The database: one SQLite file, $DATA_DIR/$DB_FILE (default app.db; /data on the server, ./data on your laptop).
// node:sqlite is built into Node 22: no native module to compile, it runs on ARM64 as is.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type Item = { id: number; title: string; created_at: string };
export type Member = { id: number; name: string; created_at: string };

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

// Pass ":memory:" in the tests: a fresh, empty database each time.
export function openDb(dataDir: string, dbFile = "app.db"): DatabaseSync {
  let file = ":memory:";
  if (dataDir !== ":memory:") {
    mkdirSync(dataDir, { recursive: true });
    file = join(dataDir, dbFile);
  }
  const db = new DatabaseSync(file);
  // Add a table: one more CREATE TABLE IF NOT EXISTS here (see docs/stack.md).
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS members (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      description  TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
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
  const row = db
    .prepare("INSERT INTO items (title) VALUES (?) RETURNING id, title, created_at")
    .get(title) as Item;
  return row;
}

export function listMembers(db: DatabaseSync): Member[] {
  return db.prepare("SELECT id, name, created_at FROM members ORDER BY id").all() as Member[];
}

export function addMember(db: DatabaseSync, name: string): Member {
  return db
    .prepare("INSERT INTO members (name) VALUES (?) RETURNING id, name, created_at")
    .get(name) as Member;
}

export function addExpense(db: DatabaseSync, expense: NewExpense): Expense {
  db.exec("BEGIN");
  try {
    const row = db
      .prepare(
        "INSERT INTO expenses (description, amount_cents, payer_id) VALUES (?, ?, ?) RETURNING id, description, amount_cents, payer_id, created_at",
      )
      .get(expense.description, expense.amount_cents, expense.payer_id) as Omit<
      Expense,
      "participant_ids"
    >;
    const insertParticipant = db.prepare(
      "INSERT INTO expense_participants (expense_id, member_id) VALUES (?, ?)",
    );
    for (const memberId of expense.participant_ids) {
      insertParticipant.run(row.id, memberId);
    }
    db.exec("COMMIT");
    return { ...row, participant_ids: [...expense.participant_ids] };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function listExpenses(db: DatabaseSync): Expense[] {
  const rows = db
    .prepare(
      "SELECT id, description, amount_cents, payer_id, created_at FROM expenses ORDER BY id",
    )
    .all() as Omit<Expense, "participant_ids">[];
  const participantsStmt = db.prepare(
    "SELECT member_id FROM expense_participants WHERE expense_id = ? ORDER BY member_id",
  );
  return rows.map((row) => ({
    ...row,
    participant_ids: (participantsStmt.all(row.id) as { member_id: number }[]).map(
      (p) => p.member_id,
    ),
  }));
}

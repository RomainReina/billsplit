// The database: one SQLite file, $DATA_DIR/$DB_FILE (default app.db; /data on the server, ./data on your laptop).
// node:sqlite is built into Node 22: no native module to compile, it runs on ARM64 as is.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type Item = { id: number; title: string; created_at: string };
export type Member = { id: number; name: string; created_at: string };

// Pass ":memory:" in the tests: a fresh, empty database each time.
export function openDb(dataDir: string, dbFile = "app.db"): DatabaseSync {
  let file = ":memory:";
  if (dataDir !== ":memory:") {
    mkdirSync(dataDir, { recursive: true });
    file = join(dataDir, dbFile);
  }
  const db = new DatabaseSync(file);
  // Add a table: one more CREATE TABLE IF NOT EXISTS here (see docs/stack.md).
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

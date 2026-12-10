// The JSON API. Add a route: one more app.get / app.post here, with its test in tests/api.test.ts.
import express from "express";
import type { DatabaseSync } from "node:sqlite";
import { addItem, addMember, listItems, listMembers } from "./db.js";

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json());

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
    res.status(201).json(addMember(db, name));
  });

  return app;
}

// Expense validation — the only validation boundary (DES-003). Exhaustive: the domain layer trusts its input.
import type { DatabaseSync } from "node:sqlite";
import { listMembers, type NewExpense } from "./db.js";

const MAX_AMOUNT_CENTS = 100_000_000;
const MAX_DESCRIPTION = 200;

export type ValidationResult =
  | { ok: true; value: NewExpense }
  | { ok: false; error: string };

export function validateExpense(db: DatabaseSync, input: unknown): ValidationResult {
  const body = (input ?? {}) as Record<string, unknown>;

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length === 0 || description.length > MAX_DESCRIPTION) {
    return { ok: false, error: "description must have 1 to 200 characters" };
  }

  const amount = body.amount_cents;
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1 || amount > MAX_AMOUNT_CENTS) {
    return { ok: false, error: "amount_cents must be an integer between 1 and 100000000" };
  }

  const memberIds = new Set(listMembers(db).map((m) => m.id));

  const payerId = body.payer_id;
  if (typeof payerId !== "number" || !Number.isInteger(payerId) || !memberIds.has(payerId)) {
    return { ok: false, error: "payer_id must be an existing member" };
  }

  const rawParticipants = body.participant_ids;
  if (!Array.isArray(rawParticipants) || rawParticipants.length === 0) {
    return { ok: false, error: "participant_ids must be a non-empty array" };
  }

  const participants: number[] = [];
  for (const id of rawParticipants) {
    if (typeof id !== "number" || !Number.isInteger(id) || !memberIds.has(id)) {
      return { ok: false, error: "each participant must be an existing member" };
    }
    if (participants.includes(id)) {
      return { ok: false, error: "participants must be unique" };
    }
    participants.push(id);
  }

  return {
    ok: true,
    value: {
      description,
      amount_cents: amount,
      payer_id: payerId,
      participant_ids: participants,
    },
  };
}

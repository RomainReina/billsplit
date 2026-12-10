// Expense validation — a pure boundary helper (DES-003). It never touches the DB: the caller passes the member ids.
import type { NewExpense } from "./db.js";

const MAX_AMOUNT_CENTS = 100_000_000;
const MAX_DESCRIPTION = 200;

export type ValidationResult =
  | { ok: true; value: NewExpense }
  | { ok: false; error: string };

export function validateExpense(input: unknown, memberIds: ReadonlySet<number>): ValidationResult {
  const body = (input ?? {}) as Record<string, unknown>;

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length === 0 || description.length > MAX_DESCRIPTION) {
    return { ok: false, error: `description must have 1 to ${MAX_DESCRIPTION} characters` };
  }

  const amount = body.amount_cents;
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1 || amount > MAX_AMOUNT_CENTS) {
    return { ok: false, error: `amount_cents must be an integer between 1 and ${MAX_AMOUNT_CENTS}` };
  }

  const payerId = body.payer_id;
  if (typeof payerId !== "number" || !Number.isInteger(payerId) || !memberIds.has(payerId)) {
    return { ok: false, error: "payer_id must be an existing member" };
  }

  const rawParticipants = body.participant_ids;
  if (!Array.isArray(rawParticipants) || rawParticipants.length === 0) {
    return { ok: false, error: "participant_ids must be a non-empty array" };
  }

  const seen = new Set<number>();
  const participants: number[] = [];
  for (const id of rawParticipants) {
    if (typeof id !== "number" || !Number.isInteger(id) || !memberIds.has(id)) {
      return { ok: false, error: "each participant must be an existing member" };
    }
    if (seen.has(id)) {
      return { ok: false, error: "participants must be unique" };
    }
    seen.add(id);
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

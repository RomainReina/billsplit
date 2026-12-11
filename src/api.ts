// The page talks to the server only through these functions (DES-007).
export type Item = { id: number; title: string; created_at: string };
export type Member = { id: number; name: string };
export type Share = { member_id: number; share_cents: number };

// What POST /api/expenses returns — the row it stored, with NO shares (DES-009 exposes the split on
// the GET listing only). Kept distinct from `Expense` so addExpense()'s type does not promise shares.
export type CreatedExpense = {
  id: number;
  description: string;
  amount_cents: number;
  payer_id: number;
  participant_ids: number[];
  created_at: string;
};

// What GET /api/expenses returns: each expense plus its per-participant shares (REQ-008 / DES-009).
export type Expense = CreatedExpense & { shares: Share[] };
export type Balance = { member_id: number; name: string; balance_cents: number };

// Surface the API's `{error}` message when it has one (REQ-006 / REQ-007 AC5).
async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown };
    if (body && typeof body.error === "string" && body.error) return body.error;
  } catch {
    /* a non-JSON body (e.g. an oversized response) — fall back */
  }
  return fallback;
}

export async function fetchItems(): Promise<Item[]> {
  const res = await fetch("/api/items");
  if (!res.ok) throw new Error(await errorMessage(res, `GET /api/items: ${res.status}`));
  return res.json();
}

export async function createItem(title: string): Promise<Item> {
  const res = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) throw new Error(await errorMessage(res, `POST /api/items: ${res.status}`));
  return res.json();
}

export async function fetchMembers(): Promise<Member[]> {
  const res = await fetch("/api/members");
  if (!res.ok) throw new Error(await errorMessage(res, `GET /api/members: ${res.status}`));
  return res.json();
}

export async function addMember(name: string): Promise<Member> {
  const res = await fetch("/api/members", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(await errorMessage(res, `POST /api/members: ${res.status}`));
  return res.json();
}

export async function fetchExpenses(): Promise<Expense[]> {
  const res = await fetch("/api/expenses");
  if (!res.ok) throw new Error(await errorMessage(res, `GET /api/expenses: ${res.status}`));
  return res.json();
}

export type NewExpense = {
  description: string;
  amount_cents: number;
  payer_id: number;
  participant_ids: number[];
};

export async function addExpense(expense: NewExpense): Promise<CreatedExpense> {
  const res = await fetch("/api/expenses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(expense),
  });
  if (!res.ok) throw new Error(await errorMessage(res, `POST /api/expenses: ${res.status}`));
  return res.json();
}

export async function fetchBalances(): Promise<Balance[]> {
  const res = await fetch("/api/balances");
  if (!res.ok) throw new Error(await errorMessage(res, `GET /api/balances: ${res.status}`));
  return res.json();
}

// TASK-024 / REQ-007 AC8 (DES-011): the settle-up payments — one money rule with the balances, so the
// page renders exactly what the server computed (no client arithmetic). DEC-024 fixes the order.
export type Payment = { from_member_id: number; to_member_id: number; amount_cents: number };

export async function settleUp(): Promise<Payment[]> {
  const res = await fetch("/api/settle-up");
  if (!res.ok) throw new Error(await errorMessage(res, `GET /api/settle-up: ${res.status}`));
  return res.json();
}

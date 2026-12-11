// PREVIEW shell for sprint 3 (TASK-008) — the first BillSplit page.
// Layout: one scrollable page, three stacked sections — Members, Add expense,
// Balances (DES-006 / DEC-019). Every displayed value is a React text node;
// raw-HTML injection props are forbidden (DES-006 control / REQ-007 AC6, enforced
// by tests/policy.test.ts TST-021).
//
// PREVIEW: the data below is PLACEHOLDER. PRODUCE replaces it with
// fetchMembers() / fetchExpenses() / fetchBalances() from src/api.ts (DES-007)
// and re-reads after each mutation (DES-008). The submit handlers are STUBS:
// they set a placeholder message so the status/error surface is exercised, but
// they are NOT the production write path.
import { useState, type FormEvent } from "react";

type Member = { id: number; name: string };
type Balance = { member_id: number; name: string; balance_cents: number };

// PREVIEW: placeholder members — PRODUCE calls fetchMembers() (DES-007).
// Set to [] to see the empty state (REQ-007 AC1).
const PREVIEW_MEMBERS: Member[] = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
  { id: 3, name: "Carol" },
];

// PREVIEW: placeholder balances — PRODUCE calls fetchBalances() (DES-007).
// Set to [] to see the zero-balances state (REQ-007 AC4).
const PREVIEW_BALANCES: Balance[] = [
  { member_id: 1, name: "Alice", balance_cents: 5500 },
  { member_id: 2, name: "Bob", balance_cents: -2000 },
  { member_id: 3, name: "Carol", balance_cents: -3500 },
];

const PREVIEW_ERROR = "PREVIEW: the API's message appears here (REQ-007 AC5).";

function formatCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export default function App() {
  const [memberName, setMemberName] = useState("");
  const [memberMessage, setMemberMessage] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseMessage, setExpenseMessage] = useState("");

  const hasMembers = PREVIEW_MEMBERS.length > 0;

  function onAddMember(event: FormEvent) {
    event.preventDefault();
    // PREVIEW: no-op — PRODUCE calls addMember() then re-reads members (DES-008)
    // and sets this message from the API's {error} on refusal (REQ-007 AC2).
    setMemberName("");
    setMemberMessage(PREVIEW_ERROR);
  }

  function onAddExpense(event: FormEvent) {
    event.preventDefault();
    // PREVIEW: no-op — PRODUCE calls addExpense() then re-reads balances (DES-008)
    // and sets this message from the API's {error} on refusal (REQ-007 AC5).
    setDescription("");
    setAmount("");
    setExpenseMessage(PREVIEW_ERROR);
  }

  return (
    <main>
      <h1>BillSplit</h1>

      <section aria-labelledby="members-heading">
        <h2 id="members-heading">Members</h2>
        <p className="hint" id="members-hint">
          Demo data only — this list is public and unauthenticated (DES-006).
        </p>
        {hasMembers ? (
          <ul>
            {PREVIEW_MEMBERS.map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
        ) : (
          <p className="empty">No members yet — add the first one below.</p>
        )}
        <form onSubmit={onAddMember}>
          <label htmlFor="member-name">Add member</label>
          <input
            id="member-name"
            aria-describedby="members-hint"
            value={memberName}
            onChange={(event) => setMemberName(event.target.value)}
          />
          <button type="submit">Add</button>
        </form>
        {memberMessage && <p role="alert">{memberMessage}</p>}
      </section>

      <section aria-labelledby="expense-heading">
        <h2 id="expense-heading">Add expense</h2>
        <p className="hint" id="expense-hint">
          Demo data only — anyone can read this ledger (DES-006).
        </p>
        {!hasMembers && <p className="empty">Add a member first — an expense needs a payer.</p>}
        <form onSubmit={onAddExpense}>
          <label htmlFor="description">Description</label>
          <input
            id="description"
            aria-describedby="expense-hint"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <label htmlFor="amount">Amount (euros)</label>
          <input
            id="amount"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
          {/* PREVIEW: payer select + participant checkboxes are wired to
              fetchMembers() at PRODUCE (REQ-007 AC3). */}
          <button type="submit" disabled={!hasMembers}>
            Add expense
          </button>
        </form>
        {expenseMessage && <p role="alert">{expenseMessage}</p>}
      </section>

      <section aria-labelledby="balances-heading">
        <h2 id="balances-heading">Balances</h2>
        <p className="hint">A positive balance means the member is owed money.</p>
        {PREVIEW_BALANCES.length > 0 ? (
          <ul>
            {PREVIEW_BALANCES.map((balance) => (
              <li key={balance.member_id}>
                {balance.name}: {formatCents(balance.balance_cents)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No expenses yet — every balance is 0.00.</p>
        )}
      </section>
    </main>
  );
}

// The BillSplit page (TASK-008; extended by TASK-022 and TASK-024). One scrollable page with FIVE
// stacked sections — Members, Add expense, Expenses, Balances, Settle-up (DES-006 / DEC-019;
// RVW-1510 reconciled to four; DEC-026 added Settle-up). The page reaches the server only through
// src/api.ts (DES-007) and re-reads after each mutation (DES-008). Every displayed value is a
// React text node; raw-HTML injection props are forbidden (DES-006 / REQ-007 AC6;
// enforced by tests/policy.test.ts TST-021).
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  addExpense,
  addMember,
  fetchBalances,
  fetchExpenses,
  fetchMembers,
  settleUp,
  type Balance,
  type Expense,
  type Member,
  type Payment,
} from "./api";

function formatCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

function parseEurosToCents(value: string): number {
  const euros = Number(value.replace(",", "."));
  if (!Number.isFinite(euros)) return Number.NaN;
  return Math.round(euros * 100);
}

export default function App() {
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [loadError, setLoadError] = useState("");

  const [memberName, setMemberName] = useState("");
  const [memberError, setMemberError] = useState("");
  const [memberBusy, setMemberBusy] = useState(false);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState("");
  const [participantIds, setParticipantIds] = useState<number[]>([]);
  const [expenseError, setExpenseError] = useState("");
  const [expenseBusy, setExpenseBusy] = useState(false);

  // TASK-024 / REQ-007 AC8 (DES-011): the settle-up list is fetched ON CLICK — `null` = not yet shown,
  // `[]` = shown and nothing owed. The page renders the server's amounts/order (no client arithmetic).
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [settleError, setSettleError] = useState("");
  const [settleBusy, setSettleBusy] = useState(false);

  // DES-008: re-read the authoritative server state after every mutation.
  const reload = useCallback(async () => {
    try {
      const [nextMembers, nextExpenses, nextBalances] = await Promise.all([
        fetchMembers(),
        fetchExpenses(),
        fetchBalances(),
      ]);
      setMembers(nextMembers);
      setExpenses(nextExpenses);
      setBalances(nextBalances);
      setLoadError("");
    } catch (error) {
      setLoadError((error as Error).message);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (payerId === "" && members.length > 0) setPayerId(String(members[0].id));
  }, [members, payerId]);

  const hasMembers = members.length > 0;
  const balanceTotal = balances.reduce((sum, balance) => sum + balance.balance_cents, 0);

  function nameOfMember(id: number): string {
    return members.find((member) => member.id === id)?.name ?? `#${id}`;
  }

  function participantNames(ids: number[]): string {
    return ids.map(nameOfMember).join(", ");
  }

  async function onAddMember(event: FormEvent) {
    event.preventDefault();
    setMemberError("");
    setMemberBusy(true);
    try {
      await addMember(memberName);
      setMemberName("");
      await reload();
    } catch (error) {
      setMemberError((error as Error).message);
    } finally {
      setMemberBusy(false);
    }
  }

  async function onAddExpense(event: FormEvent) {
    event.preventDefault();
    setExpenseError("");
    setExpenseBusy(true);
    try {
      await addExpense({
        description,
        amount_cents: parseEurosToCents(amount),
        payer_id: Number(payerId),
        participant_ids: participantIds,
      });
      setDescription("");
      setAmount("");
      setParticipantIds([]);
      await reload();
    } catch (error) {
      setExpenseError((error as Error).message);
    } finally {
      setExpenseBusy(false);
    }
  }

  function toggleParticipant(id: number) {
    setParticipantIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }

  // REQ-007 AC8: fetch the settle-up answer on click. On error, show the API's message and leave the
  // list un-shown (the button returns to "Show settle-up") — the page never crashes (REQ-006 pattern).
  async function onSettleUp() {
    setSettleError("");
    setSettleBusy(true);
    try {
      setPayments(await settleUp());
    } catch (error) {
      setSettleError((error as Error).message);
      setPayments(null);
    } finally {
      setSettleBusy(false);
    }
  }

  return (
    <main>
      <h1>BillSplit</h1>
      <p className="hint" id="demo-data-hint">
        Demo data only — this ledger is public and unauthenticated (DES-006).
      </p>
      {loadError && <p role="alert">{loadError}</p>}

      <section aria-labelledby="members-heading">
        <h2 id="members-heading">Members</h2>
        {hasMembers ? (
          <ul>
            {members.map((member) => (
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
            aria-describedby="demo-data-hint"
            value={memberName}
            onChange={(event) => setMemberName(event.target.value)}
          />
          <button type="submit" disabled={memberBusy}>
            Add
          </button>
        </form>
        {memberError && <p role="alert">{memberError}</p>}
      </section>

      <section aria-labelledby="expense-heading">
        <h2 id="expense-heading">Add expense</h2>
        {!hasMembers && <p className="empty">Add a member first — an expense needs a payer.</p>}
        <form onSubmit={onAddExpense}>
          <p>
            <label htmlFor="description">Description</label>
            <input
              id="description"
              aria-describedby="demo-data-hint"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </p>
          <p>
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
          </p>
          <p>
            <label htmlFor="payer">Payer</label>
            <select id="payer" value={payerId} onChange={(event) => setPayerId(event.target.value)}>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </p>
          <fieldset>
            <legend>Participants</legend>
            {members.map((member) => (
              <label key={member.id} className="check">
                <input
                  type="checkbox"
                  checked={participantIds.includes(member.id)}
                  onChange={() => toggleParticipant(member.id)}
                />
                {member.name}
              </label>
            ))}
          </fieldset>
          <button type="submit" disabled={!hasMembers || expenseBusy}>
            Add expense
          </button>
        </form>
        {expenseError && <p role="alert">{expenseError}</p>}
      </section>

      <section aria-labelledby="expenses-heading">
        <h2 id="expenses-heading">Expenses</h2>
        {expenses.length > 0 ? (
          <ul className="expenses" role="list">
            {expenses.map((expense) => (
              <li key={expense.id}>
                <p className="expense-line">
                  {expense.description}:{" "}
                  <span className="amount">{formatCents(expense.amount_cents)}</span> — paid by{" "}
                  {nameOfMember(expense.payer_id)} for {participantNames(expense.participant_ids)}
                </p>
                <ul
                  className="shares"
                  role="list"
                  aria-label={`Shares of ${expense.description}`}
                >
                  {/* RVW-1503: tolerate a response without shares (older/other caller) rather than crash. */}
                  {(expense.shares ?? []).map((share) => (
                    <li key={share.member_id}>
                      {nameOfMember(share.member_id)}{" "}
                      <span className="shares-amount">{formatCents(share.share_cents)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No expenses yet.</p>
        )}
      </section>

      <section aria-labelledby="balances-heading">
        <h2 id="balances-heading">Balances</h2>
        <p className="hint">A positive balance means the member is owed money.</p>
        {balances.length > 0 ? (
          <>
            <ul>
              {balances.map((balance) => (
                <li key={balance.member_id}>
                  {balance.name}: <span className="amount">{formatCents(balance.balance_cents)}</span>
                </li>
              ))}
            </ul>
            <p className="hint">Sum: {formatCents(balanceTotal)}</p>
          </>
        ) : (
          <p className="empty">No expenses yet — every balance is 0.00.</p>
        )}
      </section>

      {/* TASK-024 / REQ-007 AC8 (DES-011 / DEC-026): the fifth section. The list is fetched on click
          and rendered one line per payment, in the server's order (DEC-024) with the server's amounts. */}
      <section aria-labelledby="settleup-heading">
        <h2 id="settleup-heading">Settle-up</h2>
        <p className="hint">Who pays whom to clear every balance.</p>
        {!hasMembers && <p className="empty">Add a member first — settle-up needs balances.</p>}
        <button type="button" onClick={onSettleUp} disabled={!hasMembers || settleBusy}>
          {payments ? "Refresh settle-up" : "Show settle-up"}
        </button>
        {settleError && <p role="alert">{settleError}</p>}
        {payments &&
          (payments.length > 0 ? (
            <ul className="settle-up" role="list" aria-label="settle-up payments">
              {payments.map((payment) => (
                <li key={`${payment.from_member_id}-${payment.to_member_id}`}>
                  {nameOfMember(payment.from_member_id)} → {nameOfMember(payment.to_member_id)}{" "}
                  <span className="amount">{formatCents(payment.amount_cents)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">Nothing to settle up.</p>
          ))}
      </section>
    </main>
  );
}

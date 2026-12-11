// The BillSplit page (TASK-008; extended by TASK-022, TASK-024 and the sprint-8 debt pass). One
// scrollable page with FIVE stacked sections — Members, Add expense, Expenses, Balances, Settle-up
// (DES-006 / DEC-019; DEC-026). The page reaches the server only through src/api.ts (DES-007) and
// re-reads after each mutation (DES-008). Every displayed value is a React text node; raw-HTML
// injection props are forbidden (DES-006 / REQ-007 AC6; enforced by tests/policy.test.ts TST-021).
//
// sprint-8 debt pass: RVW-1410 (a loading state), 1411 (friendly error copy), 1412 (client
// validation), 1413 (aria-busy + status), 1414 (a failed refresh after a write), 1415 (field-linked
// errors), 1417 (integer-cents parsing), 1420 (the payer default recorded).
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

// RVW-1417: parse an amount typed in euros to integer cents WITHOUT float math. Accepts a comma
// decimal separator; rejects more than two decimals or a non-numeric value (returns NaN).
function parseEurosToCents(value: string): number {
  const trimmed = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(trimmed)) return Number.NaN;
  const [whole, fraction = ""] = trimmed.split(".");
  return Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
}

// RVW-1411: map the API's field-level literals to a sentence a flatmate understands; anything
// unknown falls back to the raw message (never hidden).
function friendlyError(message: string): string {
  const known: Array<[RegExp, string]> = [
    [/^name must have/, "Enter a name of 1 to 60 characters."],
    [/^description must have/, "Enter a description of 1 to 200 characters."],
    [/^amount_cents must be/, "Enter an amount greater than 0 (up to 1,000,000)."],
    [/^payer_id must be/, "Choose a payer from the list."],
    [/^participant_ids must be/, "Choose at least one participant."],
    [/^each participant must be/, "Every participant must be a member."],
    [/^participants must be unique/, "Choose each participant only once."],
    [/^member limit of/, "This flat already has the maximum number of members."],
    [/^expense limit of/, "This flat already has the maximum number of expenses."],
    [/^internal error$/, "Something went wrong on the server — please try again."],
  ];
  for (const [pattern, text] of known) if (pattern.test(message)) return text;
  return message;
}

type LoadState = "loading" | "ready" | "error";

export default function App() {
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  // RVW-1410: distinguish "loading" from "no data" so the empty states are only shown once the
  // first read has settled.
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState("");

  const [memberName, setMemberName] = useState("");
  const [memberError, setMemberError] = useState("");
  const [memberNotice, setMemberNotice] = useState("");
  const [memberBusy, setMemberBusy] = useState(false);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState("");
  const [participantIds, setParticipantIds] = useState<number[]>([]);
  const [expenseError, setExpenseError] = useState("");
  const [expenseNotice, setExpenseNotice] = useState("");
  const [expenseBusy, setExpenseBusy] = useState(false);

  // TASK-024 / REQ-007 AC8 (DES-011): the settle-up list is fetched ON CLICK — `null` = not yet shown,
  // `[]` = shown and nothing owed.
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [settleError, setSettleError] = useState("");
  const [settleBusy, setSettleBusy] = useState(false);

  // DES-008: re-read the authoritative server state after every mutation. Returns whether the read
  // succeeded, so a caller can tell "saved" from "saved but not refreshed" (RVW-1414).
  const reload = useCallback(async (): Promise<boolean> => {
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
      setLoadState("ready");
      return true;
    } catch (error) {
      setLoadError((error as Error).message);
      setLoadState("error");
      return false;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  // RVW-1420: the payer default is the first joined member — a deliberate default (not a REQ), so a
  // flat's usual payer is preselected; the user can always change it.
  useEffect(() => {
    if (payerId === "" && members.length > 0) setPayerId(String(members[0].id));
  }, [members, payerId]);

  const ready = loadState === "ready";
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
    setMemberNotice("");
    // RVW-1412: validate before the round-trip (the server still enforces its own rules).
    if (memberName.trim().length === 0) {
      setMemberError("Enter a name.");
      return;
    }
    setMemberBusy(true);
    try {
      await addMember(memberName);
      const refreshed = await reload();
      if (refreshed) {
        setMemberName("");
        setMemberNotice(`${memberName.trim()} added.`);
      } else {
        setMemberNotice(`${memberName.trim()} saved, but the list could not be refreshed — reload the page.`);
      }
    } catch (error) {
      setMemberError(friendlyError((error as Error).message));
    } finally {
      setMemberBusy(false);
    }
  }

  async function onAddExpense(event: FormEvent) {
    event.preventDefault();
    setExpenseError("");
    setExpenseNotice("");
    // RVW-1412: catch the common mistakes before posting (the server still enforces its own rules).
    const amountCents = parseEurosToCents(amount);
    if (description.trim().length === 0) return setExpenseError("Enter a description.");
    if (!Number.isFinite(amountCents) || amountCents < 1) return setExpenseError("Enter an amount greater than 0.");
    if (participantIds.length === 0) return setExpenseError("Choose at least one participant.");
    setExpenseBusy(true);
    try {
      await addExpense({
        description,
        amount_cents: amountCents,
        payer_id: Number(payerId),
        participant_ids: participantIds,
      });
      const refreshed = await reload();
      if (refreshed) {
        setDescription("");
        setAmount("");
        setParticipantIds([]);
        setExpenseNotice("Expense added.");
      } else {
        setExpenseNotice("Expense saved, but the list could not be refreshed — reload the page.");
      }
    } catch (error) {
      setExpenseError(friendlyError((error as Error).message));
    } finally {
      setExpenseBusy(false);
    }
  }

  function toggleParticipant(id: number) {
    setParticipantIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }

  // REQ-007 AC8: fetch the settle-up answer on click.
  async function onSettleUp() {
    setSettleError("");
    setSettleBusy(true);
    try {
      setPayments(await settleUp());
    } catch (error) {
      setSettleError(friendlyError((error as Error).message));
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

      {/* RVW-1410/1413: a programmatic loading / error status before the sections read. */}
      {loadState === "loading" && <p role="status">Loading…</p>}
      {loadState === "error" && <p role="alert">Could not load the flat: {loadError}</p>}

      <section aria-labelledby="members-heading" aria-busy={loadState === "loading"}>
        <h2 id="members-heading">Members</h2>
        {ready && hasMembers && (
          <ul>
            {members.map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
        )}
        {ready && !hasMembers && <p className="empty">No members yet — add the first one below.</p>}
        <form onSubmit={onAddMember} aria-busy={memberBusy}>
          <label htmlFor="member-name">Add member</label>
          <input
            id="member-name"
            required
            maxLength={60}
            aria-describedby={memberError ? "member-error" : "demo-data-hint"}
            aria-invalid={memberError ? true : undefined}
            value={memberName}
            onChange={(event) => setMemberName(event.target.value)}
          />
          <button type="submit" disabled={memberBusy}>
            {memberBusy ? "Adding…" : "Add member"}
          </button>
        </form>
        {memberError && (
          <p role="alert" id="member-error" className="error">
            {memberError}
          </p>
        )}
        {memberNotice && (
          <p role="status" className="notice">
            {memberNotice}
          </p>
        )}
      </section>

      <section aria-labelledby="expense-heading" aria-busy={loadState === "loading"}>
        <h2 id="expense-heading">Add expense</h2>
        {ready && !hasMembers && (
          <p className="empty">Add a member first — an expense needs a payer.</p>
        )}
        <form onSubmit={onAddExpense} aria-busy={expenseBusy}>
          <p>
            <label htmlFor="description">Description</label>
            <input
              id="description"
              required
              maxLength={200}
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
              required
              aria-describedby={expenseError ? "expense-error" : "demo-data-hint"}
              aria-invalid={expenseError ? true : undefined}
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
            <legend>Participants (choose at least one)</legend>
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
            {expenseBusy ? "Adding…" : "Add expense"}
          </button>
        </form>
        {expenseError && (
          <p role="alert" id="expense-error" className="error">
            {expenseError}
          </p>
        )}
        {expenseNotice && (
          <p role="status" className="notice">
            {expenseNotice}
          </p>
        )}
      </section>

      <section aria-labelledby="expenses-heading" aria-busy={loadState === "loading"}>
        <h2 id="expenses-heading">Expenses</h2>
        {ready && expenses.length > 0 && (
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
                  {/* RVW-1503: tolerate a response without shares rather than crash.
                      RVW-1522: the amount is right-aligned via CSS (the text stays "Name 00.00"). */}
                  {(expense.shares ?? []).map((share) => (
                    <li key={share.member_id}>
                      <span>{nameOfMember(share.member_id)}</span>{" "}
                      <span className="shares-amount">{formatCents(share.share_cents)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
        {ready && expenses.length === 0 && <p className="empty">No expenses yet.</p>}
      </section>

      <section aria-labelledby="balances-heading" aria-busy={loadState === "loading"}>
        <h2 id="balances-heading">Balances</h2>
        <p className="hint">A positive balance means the member is owed money.</p>
        {ready && balances.length > 0 && (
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
        )}
        {ready && balances.length === 0 && (
          <p className="empty">No expenses yet — every balance is 0.00.</p>
        )}
      </section>

      {/* TASK-024 / REQ-007 AC8 (DES-011 / DEC-026): the fifth section. */}
      <section aria-labelledby="settleup-heading" aria-busy={settleBusy}>
        <h2 id="settleup-heading">Settle-up</h2>
        <p className="hint">Who pays whom to clear every balance.</p>
        {ready && !hasMembers && (
          <p className="empty">Add a member first — settle-up needs balances.</p>
        )}
        <button type="button" onClick={onSettleUp} disabled={!hasMembers || settleBusy}>
          {settleBusy ? "Loading…" : payments ? "Refresh settle-up" : "Show settle-up"}
        </button>
        {settleError && (
          <p role="alert" className="error">
            {settleError}
          </p>
        )}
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

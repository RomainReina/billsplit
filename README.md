# BillSplit

**Who it is for, and the problem it solves:** a person who shares a flat records the bills they paid, sees each flatmate's net balance, and **settles up in the fewest possible transfers** — one shared, trustworthy record instead of memory and guesswork.

## Run it

```bash
npm install
npm test              # the tests, in watch mode (npm run test:run to run them once)
npm run dev           # http://localhost:3000 — the pages and the API, reloaded on each change
```

Production (as in the container):

```bash
npm run build         # builds the SPA + the server
npm start             # serves the built app on :3000 (data in ./data/app.db)
```

## Live

**https://miniproject-learnerv05.gse.streamtex.org**

Deployed as one container (linux/arm64) on the course server.

> **Note on data:** the course helper `tutor data` (which mounts a persistent `/data` so the SQLite DB survives redeploys) **rejects the identifier `learnerv05`** — it requires the `v` + two-digit form (`v05`). With `learnerv05`, the database **resets on each redeploy**. To make it persist, set `DEPLOY_USER=v05` and re-run the deploy + `tutor data`.

## Known limits

- **No accounts** — the flat's ledger is public and unauthenticated (by design); anyone with the address can read and write it.
- **No editing or deleting** an expense once it is added (the ledger is append-only).
- **Settle-up is a button** — the list is fetched on click and reflects the balances **at that moment**; add an expense and click again to refresh.
- **Settle-up is the exact minimum only up to 8 members with a non-zero balance**; beyond that it falls back to a bounded greedy rule (still valid, not guaranteed to be the absolute fewest payments).
- **No member removal** yet; **no accessibility baseline** yet.
- Amounts are **euros**, integer cents, one share per participant (no weighted shares).

## Demo script (5–7 minutes)

1. **Members** — show the flat's members (add one if you like).
2. **Add expense** — record a bill: a description, an amount, who paid, and who shares it.
3. **Expenses** — show the list: each expense with its payer, its participants, and **each participant's share** (one money rule with the balances).
4. **Balances** — show each member's net balance (they sum to 0.00).
5. **Settle-up** — click **Show settle-up**: the fewest payments that clear everyone (e.g. *Bob → Alice 20.00*, *Carol → Alice 35.00*).

Then refresh the page (or open it in another browser) to show the data **persists**.

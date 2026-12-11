# BillSplit

**Who it is for, and the problem it solves:** a person who shares a flat records the bills they paid, sees each flatmate's net balance, and **settles up in the fewest possible transfers** — one shared, trustworthy record instead of memory and guesswork.

## Run it

Requires **Node ≥ 22.13** (the server uses the built-in `node:sqlite`).

```bash
npm install
npm test              # the tests, in watch mode (npm run test:run to run them once)
npm run dev           # http://localhost:3000 — the pages and the API, reloaded on each change
```

Production (as in the container):

```bash
npm run build
NODE_ENV=production npm start      # serves the BUILT app on :3000 — data in ./data/app.db (laptop)
```

> Without `NODE_ENV=production`, `npm start` serves the Vite dev middleware (source, not the built bundle). In the container, `DATA_DIR=/data` and `DB_FILE=miniproject.db`, so production data is **`/data/miniproject.db`**.

## Live

**https://miniproject-v05.gse.streamtex.org**

Deployed as one container (linux/arm64) on the course server; the SQLite database lives under **`/data`**, so it **survives redeploys**.

> A second, earlier app exists at `miniproject-learnerv05.gse.streamtex.org` — **deprecated**. It is not the deliverable and has **no persistent `/data`** (the course tool rejects the `learnerv05` identifier); it should be removed by the trainer.

## Known limits

- **No accounts** — the flat's ledger is public and unauthenticated (by design); anyone with the address can read and write it. **Enter fictitious data only** — the database is deleted after the course.
- **Hard caps:** at most **50 members** and **5,000 expenses** per flat; amounts are **euros**, integer cents.
- **No editing or deleting** an expense once it is added (the ledger is append-only).
- **Settle-up is a button** — the list is fetched on click and reflects the balances **at that moment**; add an expense and click again to refresh.
- **Settle-up is the exact minimum only up to 8 members with a non-zero balance**; beyond that it falls back to a bounded greedy rule (still valid, not guaranteed to be the absolute fewest payments).
- **No member removal** yet; **no accessibility baseline** yet.
- One share per participant (no weighted shares).

## Ethics and data

- This is a **course demo**: no real names, amounts or personal data.
- **No secret is committed** — the deploy token lives only in a git-ignored `.env`, and the app needs no secrets.
- Built on the course stacks (React + Vite + TypeScript, Node + Express, `node:sqlite`); dependencies are under their respective licences.

## Demo script (5–7 minutes)

1. **Members** — show the flat's members (add one if you like).
2. **Add expense** — record a bill: a description, an amount, who paid, and who shares it.
3. **Expenses** — show the list: each expense with its payer, its participants, and **each participant's share** (one money rule with the balances).
4. **Balances** — show each member's net balance (they sum to 0.00).
5. **Settle-up** — click **Show settle-up**: the fewest payments that clear everyone (e.g. *Bob → Alice 20.00*, *Carol → Alice 35.00*).

Then **reload the page** (or open the URL in another browser) to show the data **persists**.

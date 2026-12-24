# Urahn Atelier

Urahn with agents that search elsewhere. The first piece: "Verwandte finden" on a person's page asks WikiTree for entries and the newspaper portal of the Deutsche Digitale Bibliothek for notices about the person, and its archive files for traces of them, has each find checked by another agent, holds the sources against each other, compares the family there with the tree and takes a relative over with a citation. "Lohnende Suchen" in the sidebar lists whom a search is worth starting for. Why it is built this way: [Atelier ADR 001](docs/adr/001-atelier-searches-elsewhere-and-writes-nothing-itself.md).

| Path | What |
| --- | --- |
| `src/extension.tsx` | What Atelier puts into Urahn: pages, sections, texts |
| `src/research/` | What is asked, the comparison with the tree, taking over |
| `src/find/`, `src/leads/` | "Verwandte finden" and "Lohnende Suchen" |
| `src/locales/` | The texts, in five languages |
| `e2e/` | End-to-end tests, on the harness of `apps/web/e2e` |
| `api/research.ts` | The Vercel Function; everything it does is in `server/` |
| `server/agents.ts` | Researcher, newspaper reader, archivist and sceptic |
| `server/wikitree.ts` | The online tree, through its public API |
| `server/newspapers.ts` | The newspapers, through the public index of the DDB |
| `server/archives.ts` | The files of German archives, through the same index |
| `server/passages.ts` | What newspapers and archives have in common |
| `api/auth.ts`, `api/trees.ts` | Signing in, and the trees of an account; both lead to `server/accounts/` |
| `server/accounts/` | Better Auth, the database of each tree, the mail with the link ([Atelier ADR 002](docs/adr/002-atelier-keeps-trees-in-accounts.md)) |
| `src/account/` | The page to sign in on, and the copy of a tree the browser reads from |
| `scripts/probe.ts` | Asks the real sources, reads only, costs nothing |

## Run

```sh
bun run --filter @urahn/atelier dev    # http://localhost:5174
bun run --filter @urahn/atelier probe Schumann 1810    # do the sources still answer as expected?
bun run --filter @urahn/atelier e2e    # builds, then a few seconds
```

A search needs a key for the Vercel AI Gateway. It is entered in the section itself, once per browser, and everyone uses their own; the server has none (Atelier ADR 001).

In `dev`, accounts work without any service: sign in as `du@example.com`, and the link stands in the terminal. The databases are files in `apps/atelier/.data`; delete the folder to start afresh.

The tests need neither key nor network: the model and the sources are stood in for. The recorded answers follow what the sources really send; the probe tells whether they still do.

## Publish

A Vercel project of its own with the root directory `apps/atelier` and `TREE_UTILE_TOKEN` as in the other projects. No key for a model belongs in its settings: every search runs on the key of the person who starts it. Turn on Deployment Protection while Atelier is not meant for everyone. `ATELIER_RESEARCHER_MODEL`, `ATELIER_READER_MODEL`, `ATELIER_ARCHIVIST_MODEL` and `ATELIER_SCEPTIC_MODEL` pick another model for one agent.

### Accounts

Atelier has accounts once all of these are set in the Vercel project; while one is missing it works without.

| Setting | What |
| --- | --- |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32`; a new one signs everybody out |
| `ATELIER_INVITED` | The addresses that may sign in, with commas |
| `ATELIER_MAIL_FROM` | The sender, on a domain verified at Resend, e.g. `Urahn Atelier <atelier@urahn.app>` |
| `RESEND_API_KEY` | Sends the mail with the link |
| `TURSO_ORGANIZATION`, `TURSO_GROUP` | Where the databases are made; the group must be libSQL, not the newer engine (no FTS5) |
| `TURSO_API_TOKEN` | Makes and deletes databases |
| `TURSO_GROUP_TOKEN` | Opens every database of the group |
| `TURSO_ACCOUNTS_URL` | The database of the accounts, in the same group (`libsql://…`) |

The tables are made on the first request. `ATELIER_URL` overrides the address the links lead to.

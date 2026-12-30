# Atelier ADR 002 — Atelier keeps trees in accounts, one database for each

**Context.** Searches that run overnight, several devices and a family working on one tree all need the tree on a server. Manuel considered on 2026-12-23 keeping all data of Atelier there, persons included, and asked for accounts to be built. Urahn itself stays as it is: local, without an account.

**Decision.**

- **Better Auth, by a link in a mail.** Signing in is not something to write oneself: links that hold once, sessions, limits on how often one may try. Better Auth is a library, so the accounts lie in a database of ours. No password exists. Everything Atelier knows of it is in `apps/atelier/server/accounts/auth.ts`.
- **By invitation.** Only addresses in `ATELIER_INVITED` get a link. Every other address gets the same answer and no mail. Who is taken off the list is out with the next request, whatever their cookie says.
- **The link leads to a button.** Programs that check the links of a mail would use the token up before the reader does. It stands after `#`, so it is in no server's log, and the database holds only its hash.
- **One SQLite database for each tree**, at Turso (libSQL), made through its Platform API. Schema, migrations and full-text search of Urahn run on it unchanged. The accounts and the list of trees have a database of their own. The group must be of the libSQL kind: Turso's newer engine has no FTS5.
- **A tree is separated by its database, not by a condition in each query.** The server asks once whose tree it is, then runs the statements the app sends. It takes only statements that change rows or tables: `ATTACH` and `PRAGMA` could reach beyond the tree.
- **The browser reads from a copy.** `openSyncedDatabase` loads the tree once into SQLite in memory, and every read is answered there. After each save the app reads the whole tree anew; over the network that would be 6 MB each time for 3,000 persons. A change goes to the server first and into the copy once it is stored.
- **A change on an old state is refused.** Each tree has a revision, and a change names the one it was made on, checked within the same transaction. If another device was faster, the copy is loaded anew, the app says so, and the user saves again; an open edit page keeps its entries. Coming back to a tab asks whether there is something new.
- **Large changes go over in parts.** Vercel's functions take 4.5 MB per request, and reading in a family of 3,000 persons is one change of 5.5 MB packed. The parts are laid down in the tree's database and run as one transaction with the last request.

**Consequences.** For citations, conflicting values and search nothing changes: it is the same database with the same rows. A deployment without the settings works as before, without accounts. Projects already in the browser stay listed beside those of the account; "Duplizieren" brings one over. Photos and documents still lie in the browser they were added in, until there is a store for files. Without a connection nothing can be saved. Before anybody but Manuel is invited, Atelier needs a privacy page: it then holds data of living people.

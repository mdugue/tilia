# ADR 001 — Storage ports

**Context.** Core must run on `bun:sqlite` (tests), SQLite WASM in a worker (web) and on the desktop (planned with `tauri-plugin-sql`, which uses a connection pool, so `BEGIN … COMMIT` spread over several calls is unsafe; the app now has its own `rusqlite` commands, ADR 006). Worker round trips are asynchronous.

**Decision.** `DatabaseAdapter` exposes only `query(statement)`, `batch(statements)` (atomic), `exportBytes()` and `close()`. Drizzle runs on top through `drizzle-orm/sqlite-proxy`; writes are built with drizzle, converted with `toStatement` and sent as one `batch`. Media bytes go through `MediaStoreAdapter` (content-addressed by SHA-256), user file exchange through `ArchiveAdapter`.

**Consequences / rules.**

- No interactive transactions, no read-your-writes inside a transaction: compute everything first, then write one batch.
- Port values are `string | number | null` only. No blobs (thumbnails are data URLs).
- Joins through the proxy must alias columns uniquely.
- `bun:sqlite` exists only in `packages/core/src/testing/`.
- Migrations are embedded TS (`migrations.generated.ts`), applied by `migrate()` with one batch per migration.

# ADR 006 — Tauri storage: own SQLite commands instead of `tauri-plugin-sql`

**Context.** `DatabaseAdapter.batch` must be atomic on one connection. Reading `tauri-plugin-sql` 2.6.0 / `sqlx-sqlite` 0.8.6 showed: every `execute` takes any pooled connection; one `execute("BEGIN; …; COMMIT")` does bind parameters sequentially across statements (`ExecuteIter.args_used`), but a failure mid-string leaves `BEGIN` open on a connection that goes back to the pool (rollback exists only for sqlx's own `Transaction`), and a follow-up `ROLLBACK` may reach another connection. The plugin also binds every number as `f64`.

**Decision.** The desktop app has its own command module `apps/desktop/src-tauri/src/db.rs` on `rusqlite` (`bundled`, includes FTS5): `db_open/query/batch/export/close`, one mutex-guarded connection per `tree.sqlite`. `db_batch` is one `rusqlite` transaction (rollback on drop). `tauri-plugin-sql` is not used; `plugin-fs` and `plugin-dialog` serve media, file exchange and project folders.

**Consequences / rules.**

- Proven by `cargo test`: failing batch commits nothing and the connection stays usable, parameters stay with their statement, FTS5 works, export yields a valid file.
- `db_query` returns rows as arrays, so duplicate column names survive; integers stay integers. Booleans, blobs and non-finite numbers are rejected.
- `journal_mode = DELETE` (no `-wal` file): `exportBytes` reads `tree.sqlite` under the connection lock. `foreign_keys = ON`, as in the test adapter.
- Only `<abs>/<Name>.urahn/tree.sqlite` can be opened; opening twice shares the connection. The command `db_close` closes it for all holders, so the app counts its open ports on a file and sends it with the last one.
- fs scope: static for `$DOCUMENT/Urahn/**` and `$APPCONFIG/**`; dialogs grant picked paths until quit; `project_allow` grants a `*.urahn` folder by path (existing project, or newly created).
- `deleteProject` deletes library folders; folders elsewhere are only forgotten (`<app config>/projects.json`).
- `openFolder("create")` uses a save dialog (name and location in one step); it never overwrites an existing project.

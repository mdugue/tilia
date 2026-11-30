# Decisions

Short log of autonomous decisions. Architecture-level ones have an ADR in `docs/adr/`.

- **D-01 Monorepo layout.** Bun workspaces with `catalog:`; packages are consumed as TypeScript source (`exports` → `src/index.ts`), no per-package build step. Vite bundles them in the apps.
- **D-02 `bun fmt` = oxfmt.** The root `fmt` script runs oxfmt (the formatter Ultracite configures), so `bun fmt --check` and the editor hook (`ultracite fix`) agree byte for byte.
- **D-03 Lint presets.** Oxlint (type-aware) with Ultracite's `core`, `react` and `drizzle` presets. Dropped: `anti-slop` and `landmines` (forbid explicit return types, `typeof` narrowing and `__tests__/` — in direct conflict with AGENTS.md, the brief's required test path and parser code), `shadcn` (not used), `vitest` (tests use `bun:test`). Disabled rules: `no-await-in-loop` (storage IO is sequential by design), `no-bitwise` (binary formats). Barrel rule is off only for package entry points.
- **D-04 Storage port without interactive transactions.** See ADR 001.
- **D-05 Thumbnails as data URLs.** `media_items.thumbnail_data_url` holds a small `data:image/webp;base64,…` string instead of a BLOB: `tauri-plugin-sql` cannot bind blobs, worker messages stay plain JSON, and `<img src>` can use the value directly.
- **D-06 Search index maintained by the repository.** `search_index` (FTS5, `unicode61 remove_diacritics 2`, prefix index) is rebuilt per entity by core code, not by triggers — documents span several tables (person + names + events + notes).
- **D-07 In-memory snapshot for graph work.** Kinship, sanity checks and layouts run on a `TreeSnapshot` loaded from SQLite; all writes go to SQLite first, then the snapshot is refreshed. SQLite stays the single source of truth.
- **D-08 Desktop database through own Rust commands.** The brief asked for `tauri-plugin-sql`. Its connection pool cannot guarantee an atomic batch (a failed multi-statement call leaves `BEGIN` open on a pooled connection) and it binds every number as REAL. The desktop app therefore ships five small `rusqlite` commands (`db_open/query/batch/export/close`); `plugin-fs` and `plugin-dialog` are used as asked. See ADR 006.
- **D-09 Web VFS `opfs-sahpool`.** Works without SharedArrayBuffer, so also on Safari / iOS; COOP/COEP headers are set anyway. One tab owns the pool (Web Lock). See ADR 004.
- **D-10 Folder mode in the browser writes the whole file.** A project folder opened through the File System Access API is loaded into a worker-side database and written back after each batch, so the folder always holds a valid `tree.sqlite` the desktop app can open.
- **D-11 Media need bytes.** A GEDCOM `OBJE` whose file is not available (plain `.ged` with local paths) is preserved in `extensions`, not turned into a media row.
- **D-12 The last open project is reopened on start** (`tilia.lastProject` in localStorage); closing a project clears it.
- **D-13 Removed-cousin terms in German** use the Onkel/Tante/Neffe/Nichte n. Grades system; from the third "Ur" on a counter is used ("3×-Urgroßvater").
- **D-14 Sorting open-ended dates.** "Before X" / "after X" cover a 25-year window next to X (ADR 002).
- **D-15 Typed i18n keys were dropped.** Typing every key made the compiler hit its instantiation depth limit; a parity test (same keys and placeholders in DE and EN, no empty namespace) guards the locales instead.

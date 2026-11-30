# Decisions

Short log of autonomous decisions. Architecture-level ones have an ADR in `docs/adr/`.

- **D-01 Monorepo layout.** Bun workspaces with `catalog:`; packages are consumed as TypeScript source (`exports` → `src/index.ts`), no per-package build step. Vite bundles them in the apps.
- **D-02 `bun fmt` = oxfmt.** The root `fmt` script runs oxfmt (the formatter Ultracite configures), so `bun fmt --check` and the editor hook (`ultracite fix`) agree byte for byte.
- **D-03 Lint presets.** Oxlint (type-aware) with Ultracite's `core`, `react` and `drizzle` presets. Dropped: `anti-slop` and `landmines` (forbid explicit return types, `typeof` narrowing and `__tests__/` — in direct conflict with AGENTS.md, the brief's required test path and parser code), `shadcn` (not used), `vitest` (tests use `bun:test`). Disabled rules: `no-await-in-loop` (storage IO is sequential by design), `no-bitwise` (binary formats). Barrel rule is off only for package entry points.
- **D-04 Storage port without interactive transactions.** See ADR 001.
- **D-05 Thumbnails as data URLs.** `media_items.thumbnail_data_url` holds a small `data:image/webp;base64,…` string instead of a BLOB: `tauri-plugin-sql` cannot bind blobs, worker messages stay plain JSON, and `<img src>` can use the value directly.
- **D-06 Search index maintained by the repository.** `search_index` (FTS5, `unicode61 remove_diacritics 2`, prefix index) is rebuilt per entity by core code, not by triggers — documents span several tables (person + names + events + notes).
- **D-07 In-memory snapshot for graph work.** Kinship, sanity checks and layouts run on a `TreeSnapshot` loaded from SQLite; all writes go to SQLite first, then the snapshot is refreshed. SQLite stays the single source of truth.

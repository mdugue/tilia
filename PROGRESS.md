# Tilia — Progress

Single source of truth for the autonomous build. Update before every commit.

## Phases

- [x] 1 Setup: monorepo, tooling, AGENTS.md, lint/format/typecheck wiring
- [x] 1 Core foundation: ports, UUIDv7, Drizzle schema, migrations (+FTS5), drizzle proxy client, BunSqliteTestAdapter, architecture guard
- [ ] 1 docs/DOMAIN_ANALYSIS.md
- [ ] 2 core: HistoricalDate engine (+ tests)
- [ ] 2 core: phonetics (Soundex, Kölner Phonetik)
- [ ] 2 core: repository/commands, TreeSnapshot, search (FTS)
- [ ] 2 core: kinship engine + DE/EN terms
- [ ] 2 core: sanity checker
- [ ] 2 core: GEDCOM syntax layer (5.5.1 + 7.0, ANSEL)
- [ ] 2 core: GEDCOM import/export mapping + lossless extensions
- [ ] 2 core: GEDZIP, `.tilia` archive, media service
- [ ] 2 core: demo project generator
- [ ] 3 apps/web: SQLite WASM OPFS worker adapter, media store, file bridge, folder access
- [ ] 3 apps/desktop: Tauri plugin-sql/fs/dialog adapters, Rust setup
- [ ] 4 ui: design system, shell, i18n, store, command palette
- [ ] 4 ui: registers (persons, families, places, sources, media, tasks)
- [ ] 4 ui: person worksheet + editors
- [ ] 4 ui: family graph (React Flow + ELK worker)
- [ ] 4 ui: fan chart + SVG export
- [ ] 4 ui: kinship calculator, sanity view
- [ ] 4 ui: mobile profile mode
- [ ] 5 integration, smoke tests (Bun.WebView), polish

## Quality gates (last run)

- [x] bun fmt --check · [x] bun check · [x] lint · [x] bun test
- [ ] web build · [ ] desktop build · [ ] cargo check

## ADRs

001 storage ports

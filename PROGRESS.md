# Tilia — Progress

Single source of truth for the autonomous build. Update before every commit.

## Phases

- [x] 1 Setup: monorepo, tooling, AGENTS.md, lint/format/typecheck wiring
- [x] 1 Core foundation: ports, UUIDv7, Drizzle schema, migrations (+FTS5), drizzle proxy client, BunSqliteTestAdapter, architecture guard
- [x] 1 docs/DOMAIN_ANALYSIS.md
- [x] 2 core: HistoricalDate engine (+ tests)
- [x] 2 core: phonetics (Soundex, Kölner Phonetik)
- [x] 2 core: repository/commands, TreeSnapshot, search (FTS)
- [x] 2 core: kinship engine + DE/EN terms
- [x] 2 core: sanity checker
- [x] 2 core: GEDCOM syntax layer (5.5.1 + 7.0, ANSEL)
- [x] 2 core: GEDCOM import/export mapping + lossless extensions
- [x] 2 core: `.tilia` archive, media service, undo/change log
- [x] 2 core: GEDZIP (with GEDCOM mapping agent)
- [x] 2 core: demo project generator
- [x] 3 apps/web: SQLite WASM OPFS worker adapter, media store, file bridge, folder access
- [x] 3 apps/desktop: Tauri adapters (rusqlite commands + plugin-fs/dialog), Rust setup
- [x] 4 ui: design system, shell, i18n, store, command palette, start screen, transfer dialog (foundation; not yet browser-verified)
- [x] 4 ui: registers (persons, families, places, sources, media, tasks)
- [x] 4 ui: person worksheet + editors
- [x] 4 ui: family graph (React Flow + ELK worker)
- [x] 4 ui: fan chart + SVG export
- [x] 4 ui: kinship calculator, sanity view
- [x] 4 ui: mobile profile mode
- [x] 5 integration: browser pass of all user flows, UI smoke test (Bun.WebView), polish

## Quality gates (last run)

- [x] bun fmt --check · [x] bun check · [x] lint · [x] bun test
- [x] web build · [ ] desktop build · [ ] cargo check

## ADRs

001 storage ports · 002 historical dates · 003 gedcom roundtrip · 004 worker/OPFS · 005 graph layout · 006 tauri storage (rusqlite commands instead of plugin-sql)

## Verified by hand in a browser (demo project, 1280px and 375px)

Start screen, demo load, overview, graph, fan chart, persons register, worksheet, event editor with godparents, new person, add partner, marriage with a date range, citation, undo, command palette (text + phonetic), kinship, plausibility, sources, places, families, EN + dark theme, mobile profile, GEDCOM import by drop, GEDCOM 7 export, `.tilia` export → import.

## Automated browser tests

`apps/web/scripts/smoke.test.ts` (storage: OPFS, rollback, reload, offline, memory fallback) and `apps/web/scripts/ui-smoke.test.ts` (UI end to end: demo, all views, create person, language, reload, GEDCOM import and export).

## Native desktop shell (added after the first desktop test)

Overlay title bar + vibrancy sidebar (macOS), native menu bar with shortcuts in DE/EN (Cmd+N, Cmd+O, Cmd+E, Cmd+K, Cmd+1…9, Cmd+,, Cmd+Z), system font, default cursor, no text selection on chrome, external links in the system browser, window size/position remembered, window theme follows the app theme, own app icon (`apps/desktop/scripts/generate-icon.ts`). Checked in the real window: light + dark, menu navigation, menu-driven theme switch. Not checked: dragging the window by the header, Cmd+Z in a text field, Windows/Linux look.

## Verified in the real Tauri window (debug `.app` bundle, macOS)

Start screen with folder buttons, demo project created under `~/Documents/Tilia/`, graph (ELK worker in WKWebView), new person, media import through the native open dialog (content-addressed file on disk, PNG thumbnail fallback), `.tilia` export through the save dialog, automatic reopen after restart, and import of that archive into the web build.

## Never verified at runtime

"Open / create project folder" dialogs on desktop, GEDCOM import through the desktop file dialog, Windows and Linux builds, real iOS Safari, Firefox, the real `showDirectoryPicker` prompt, the PWA install prompt.

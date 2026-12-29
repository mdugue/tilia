# Urahn — Current state

What exists, what is open, and where to look. The rules are in `AGENTS.md` and `packages/ui/AGENTS.md`, the reasons in `docs/DECISIONS.md` and `docs/adr/`, the released changes in `CHANGELOG.md`.

## What exists

- **Core** (`packages/core`): ports and the runtime boundary, Drizzle schema with migrations and FTS5 search, UUIDv7, `HistoricalDate`, phonetics (Soundex, Kölner Phonetik), commands and `TreeSnapshot`, drafts (`DraftTx`), kinship in five languages, sanity checks, GEDCOM 5.5.1 and 7.0 with lossless extensions (ADR 003, ADR 012), GEDZIP, `.urahn` archives, media with playback copies, undo and change history, figures of a tree, the two demo families (`docs/DEMO_FAMILIES.md`).
- **Web app** (`apps/web`): SQLite WASM in OPFS through a worker (ADR 004), several tabs on one database (D-78), a project kept in a file through the File System Access API (D-62), PWA.
- **Desktop app** (`apps/desktop`): Tauri v2 with its own `rusqlite` commands (ADR 006), native menu and window habits, files opened from the system, self-update (D-65), an MSIX package for the Microsoft Store (D-80), playback copies through `avconvert` or `ffmpeg`.
- **UI** (`packages/ui`): "Familie" as list, tree (whole family, around a person, fan, pedigree, Umfeld), map and time with one search, one chosen person and one year (ADR 020); registers for places, sources and media with search over all text and filters (D-31, D-70); one page per record in two states with drafts (D-52, D-55); the pictures on one canvas, with an edit mode (ADR 010, ADR 013, ADR 015); overview with the "Zeitband" and figures (D-86), "Zahlen"; kinship calculator, plausibility checks, change history; keyboard throughout (D-79); five languages (D-49); phones (D-68); preview features (D-91); error reports and visit counts (D-67).
- **Urahn Atelier** (`apps/atelier`, Atelier ADR 001): first piece "Verwandte finden" with WikiTree and the DDB's newspapers and archive files as its sources, and "Lohnende Suchen", the list of whom to search for; at atelier.urahn.app, for the Vercel team only.
- **Site** (`apps/site`): urahn.app in five languages, the lexicon, "Neu in Urahn" with a story per version (D-81).
- **Tutorial videos** (`apps/video`): recorded with Playwright from the demo family, built with Remotion.

## Tests

- Unit tests next to the code (`bun test`), part of the gates (`bun run gates`).
- End-to-end suite (`apps/web/e2e`, ADR 011, `bun run e2e`): Chromium, one file per kind of record and concern (`person-edit`, `person-relatives`, `family-edit`, `place-edit`, `source-edit`, `media-edit`, `tree-edit`, `edit-sessions`, `history`, `project`, `views`, `full-view`, `poster`, `duplicates`, `keyboard`, `scale`); CI runs it in three shards. Atelier has its own few in `apps/atelier/e2e`.
- Storage smoke check (`apps/web/scripts/smoke.ts` with `smoke.test.ts`, in-page part `apps/web/src/smoke-hook.ts`): OPFS, rollback, reload, offline, memory fallback, in WebKit; runs on macOS only.

## Open

**Features and loose ends**

- The page for a new person is still a form of its own (`EditFrame`), not a `RecordPage`.
- Drafts recompute the whole overlay on every action; fine for the large demo (about 3,000 persons), not measured beyond.
- Noted at D-55, check before working on them: the tree's edit mode may have no step-by-step undo, only Cancel; a picture added on a person's page may count as two changes (the file and its link); the two empty parent places of a chart carry the same name.
- Lines of a family (D-61): no descendant view, no membership shown on a profile.
- Step relations (D-88): not yet in the kinship calculator and the tree views; no word for a step-parent on the child's page.
- Error reports (D-67): nothing from Rust or from workers yet.
- Microsoft Store package (D-80): no `resources.pri`, no ARM64 package, and each version is uploaded to Partner Center by hand.
- A page of a missing person repeats its title as a paragraph.

**Waiting for a decision**

- zod at the boundaries (GEDCOM extensions, archive manifest, local storage).
- Maps provider and offline tiles.

**Not covered by the e2e suite**

The participants and citations of an event on a person, dropping files onto a page, the place map, GEDZIP, the welcome tour, the desktop shell, browsers other than Chromium.

## Never verified at runtime

- Desktop: the app updating itself (needs two published releases and a real Mac and Windows machine), the "Open / create project folder" dialogs, GEDCOM import through the desktop file dialog, Windows and Linux builds and their look, dragging the window by the header, Cmd+Z in a text field, the native menu in Spanish, French and Portuguese, the menu "Eintrag" on macOS and Windows, anything of D-80 on a real machine, the Liquid Glass window and the Icon Composer document (D-82) on macOS 26.
- Browsers: real iOS Safari, Firefox, the PWA install prompt.
- Accessibility: a screen reader.
- Languages: the texts read by a native speaker.
- Site: a published desktop build sending error reports, the live visit count.

## Where to look

- Rules: `AGENTS.md` (hard rules, commands, commits, e2e), `packages/ui/AGENTS.md` (frontend).
- Architecture: `docs/adr/` (001 storage ports, 002 historical dates, 003 GEDCOM round trip, 004 worker and OPFS, 005 graph layout, 006 Tauri storage, 008 maps, 009 view transitions, 010 tree canvas, 011 end-to-end tests, 012 GEDCOM places and standards, 013 no hidden steps and moving subjects, 014 events are edited where their principals live, 015 the picture is the page, 016 the proof standard made easy, 017 one voice and one look, 018 flows are state machines, 019 places and time are one map, 020 one family, many lenses, 021 one picture for every tree, 022 what a person is drawn with, 023 zoom and opening, 024 one way to read and press every tree); Atelier's own: `apps/atelier/docs/adr/`.
- History of decisions: `docs/DECISIONS.md`.
- Domain: `docs/DOMAIN_ANALYSIS.md`, words of the interface: `docs/GLOSSARY.md`, demo data: `docs/DEMO_FAMILIES.md`.
- Releases: `docs/RELEASING.md`.

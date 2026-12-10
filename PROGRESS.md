# Urahn — Progress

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
- [x] 2 core: `.urahn` archive, media service, undo/change log
- [x] 2 core: GEDZIP (with GEDCOM mapping agent)
- [x] 2 core: demo project generator
- [x] 3 apps/web: SQLite WASM OPFS worker adapter, media store, file bridge, folder access
- [x] 3 apps/desktop: Tauri adapters (rusqlite commands + plugin-fs/dialog), Rust setup
- [x] 4 ui: design system, shell, i18n, store, command palette, start screen, transfer dialog (foundation; not yet browser-verified)
- [x] 4 ui: registers (persons, families, places, sources, media)
- [x] 4 ui: person page (read-only detail view + separate edit view, one page since D-52) + editors
- [x] 4 ui: family graph (ELK worker, drawn on the shared ui-sdk canvas; ADR 010)
- [x] 4 ui: fan chart
- [x] 4 ui: kinship calculator, sanity view
- [x] 4 ui: mobile profile mode
- [x] 5 integration: browser pass of all user flows, UI smoke test (Bun.WebView), polish
- [x] 8 composable filters with presets and year editor (D-31, D-33), welcome screen and backup action (D-32), airy lists (D-34), real demo portraits (D-35)
- [x] 7 person picker dialog (D-29) and maps on place, person and edit pages (ADR 008)
- [x] 9 simplification and premium pass: tasks retired (D-37), one tree page (D-38), new look with Inter and Bricolage Grotesque and compact controls (D-36), fewer niche features (D-41), spelling variants (D-39), view transitions with morphing persons (ADR 009)
- [x] 6 redesign pass: list–detail navigation (ADR 007), detail/edit split, change history with redo, visit history, neutral look with Bricolage Grotesque, action bar, flexible life events, large demo family with media, playback copies for HEVC (desktop)

- [x] 10 step relatives on the profile and ties outside the family (`ASSO`), D-72
- [x] 11 the circle of a person ("Umfeld", FAN): section on the profile, names from entries become persons, kinship filter, D-75

## Quality gates (last run)

- [x] bun fmt --check · [x] bun check · [x] lint · [x] bun test
- [x] web build · [x] desktop build · [x] cargo check

## ADRs

001 storage ports · 002 historical dates · 003 gedcom roundtrip · 004 worker/OPFS · 005 graph layout · 006 tauri storage (rusqlite commands instead of plugin-sql) · 007 navigation model · 008 maps · 009 view transitions · 010 tree canvas · 011 end-to-end tests · 012 gedcom places and standards

## Verified by hand in a browser (demo project, 1280px and 375px)

Start screen, demo load, overview, graph, fan chart, persons register, person page, event editor with godparents, new person, add partner, marriage with a date range, citation, undo, command palette (text + phonetic), kinship, plausibility, sources, places, families, EN + dark theme, mobile profile, GEDCOM import by drop, GEDCOM 7 export, `.urahn` export → import.

## Verified by hand after the redesign pass (large demo, 2,963 persons / 2,441 media)

Both demo buttons on the start screen (large demo loads in under 10 s), overview, person detail view (portrait avatar, gallery, action bar, records tabs), edit view (name, sex chips, vital dates, flexible events, media, notes, family, immediately saved sections), change history (undo / redo with labels), graph, fan chart, persons register, media gallery, dark theme, 375 px.

## Register, page, edit page for every record (D-47)

Families, places, sources and media follow the persons' pattern: full-width register, read-only page, edit page; one header with pager, "…" (Delete) and Edit; shared keys. The family page tells the union (key figures, timeline, three generations). Checked in a browser with the large demo: all four sections in light, dark and at 390 px, paging with the arrow keys, `E`, Escape, save and discard on the source edit page, delete from the page. Not checked: the desktop window, and the place map (no tiles in the test environment). Open: a staged draft for the family edit page (it saves at once and ends with "Done"); creating records still happens in dialogs.

## One page per record, in two states (D-52)

A record's page is the same page when it is read and when it is edited (`RecordPage`); Edit and `E` switch the state at `…/edit`. Everything done on it while editing is a draft: commands record what they would write (`DraftTx` in core), the tree shows it as an overlay, Save writes it in one undoable step, Cancel drops it. Built for sources, places, media, families and persons; relatives are chosen in the person search, which also offers "create". Checked in a browser at 1280 px and 390 px, light and dark. All ten e2e files are adapted (123 tests). **Open:** the new-person page is still the old form; the person page keeps name, vital dates, relatives and its own events in a draft object of its own instead of the shared draft (a new event takes participants and citations only after Save); drafts recompute the whole overlay on every action (fine for the large demo, not measured beyond). Not checked: the desktop window.

**Polish after the first look (D-53):** the head of the person page keeps its shape between the states (name on one line, facts as small controls on their line, one line to add relatives); the life of a person and the shared time of a family are a timeline with a line, points and years (`components/timeline.tsx`), with the same rows in both states; the blocks of a record page glide and cross-fade between reading and editing (`RecordBlock`, ADR 009); the dotted ground is finer and fades out below the head.

**Second look (D-54):** a person's further names, call name and nickname are one line under the name in the head, in both states; a name with all its parts is edited from there (in place since D-55), and the section "Namen" is gone from the person page. Media are the same tiles for reading and editing on every record (`MediaTile`, `MediaAdd`), with the controls over the tile and, for persons, the caption under it. 126 end-to-end tests.

**Third look (D-55), one way to save:** a name with all its parts unfolds under the line of names instead of opening a dialog. Fan chart and pedigree show empty places only while the tree is edited. The tree's edit mode is an edit session like a record's edit page: Cancel and Save in the header, the count of changes under the title, one undoable step. Files added while editing belong to the draft (`stageMedia` in core, `useTakeIn` in the UI), also on the page for a new person. Undo, the change history, the home person and playback copies are refused while a draft is open. A file that is added and taken off again before Save leaves the draft (`letGoOfFile`), and a link to a record the page itself added asks to save first and then leads there (`confirmLeaving`). Guards: `draft-boundary.test.ts` (every way around `mutate`, with reasons) and `edit-sessions.test.ts` (every edit address: change, cancel, nothing stored). **Review before the merge:** a note field no longer writes when it unmounts (the draft is closed by then, so the text was stored at once); a scan added while editing is read by its file, not by a row the database does not have yet; a row that was typed in follows what a dialog wrote to it since (`useRowEdits`, `rebaseDraft`); a title field takes no line break; a link that was removed and added again offers no "Zurückholen" (it would be there twice); Cancel on the tree of somebody who was just added leads back to where editing began. 145 end-to-end tests in twelve files. **Open:** the tree's edit mode has no step-by-step undo any more, only Cancel for everything; a picture added on a person's page counts as two changes (the file and its link); the two empty parent places of a chart carry the same name.

## Open decisions (waiting for the user)

- Video conversion in the browser: ffmpeg.wasm is GPL and ~65 MB, so the web app ships the adapter interface but no converter. Desktop converts with `avconvert`.
- zod at the boundaries (GEDCOM extensions, archive manifest, localStorage), maps provider / offline tiles, a new app icon in the ink look.

## Automated browser tests

`apps/web/scripts/smoke.test.ts` (storage: OPFS, rollback, reload, offline, memory fallback) and `apps/web/scripts/ui-smoke.test.ts` (UI end to end: demo, all views, create person, language, reload, GEDCOM import and export).

**End-to-end suite (D-50, ADR 011):** `apps/web/e2e`, run with `bun run e2e`, on Linux and in CI. 145 tests in twelve files: `person-edit`, `person-relatives`, `family-edit`, `place-edit`, `source-edit`, `media-edit`, `tree-edit`, `edit-sessions`, `history`, `project`, `views`, `scale`. Not covered yet: the event editor's participants and citations on a person, dropping files onto a page, the place map, GEDZIP, the welcome tour, the desktop shell, browsers other than Chromium. Noticed while writing them and left alone: a page of a missing person repeats its title as a paragraph; there is no keyboard shortcut for undo in the web app; the person register of the large family takes about 2.5 s to open.

## Native desktop shell (added after the first desktop test)

Overlay title bar + vibrancy sidebar (macOS), native menu bar with shortcuts in DE/EN (Cmd+N, Cmd+O, Cmd+E, Cmd+K, Cmd+1…9, Cmd+,, Cmd+Z), system font, default cursor, no text selection on chrome, external links in the system browser, window size/position remembered, window theme follows the app theme, own app icon (`apps/desktop/scripts/generate-icon.ts`). Checked in the real window: light + dark, menu navigation, menu-driven theme switch. Not checked: dragging the window by the header, Cmd+Z in a text field, Windows/Linux look.

## Verified in the real Tauri window (debug `.app` bundle, macOS)

Start screen with folder buttons, demo project created under `~/Documents/Urahn/`, graph (ELK worker in WKWebView), new person, media import through the native open dialog (content-addressed file on disk, PNG thumbnail fallback), `.urahn` export through the save dialog, automatic reopen after restart, and import of that archive into the web build.

## Never verified at runtime

The desktop app updating itself (D-65; needs two published releases and a real Mac and Windows machine), "Open / create project folder" dialogs on desktop, GEDCOM import through the desktop file dialog, Windows and Linux builds, real iOS Safari, Firefox, the real `showDirectoryPicker` prompt, the PWA install prompt.

## Five languages (German, English, Spanish, French, Portuguese)

`LOCALES` in `packages/core/src/locale.ts` is the one list. Core writes and reads dates and sanity messages in all five, kinship terms come from tree-utile in all five; the UI has one folder per language, German bundled and the others loaded on demand (D-49). Checked in a browser: the welcome screen in each language picked from the system language, the fallback to English, switching with the select. Not checked: the texts by a native speaker, the native desktop menu in the new languages, `apps/web/scripts/ui-smoke.ts` after its language step moved from radios to the select (it runs on macOS only).

## Lines of a family (D-61)

A person can found a named line (`persons.lineage`); the overview lists the lines as ways into the founder's tree, and GEDCOM carries one as `FACT` + `TYPE Lineage`. Checked in a browser at 1280 px with the demo family (Lindenthal, Dresden): overview, profile reading and editing, adding and saving a line. Not checked: 390 px, dark, the desktop window. Open: a descendant view, membership on a profile.

## Error reports and visits (D-67)

Failures the app has no words for are reported to Sentry, built anew from an allow-list without the error's message; the setting "Fehlerberichte" switches them off. Vercel Web Analytics counts page views of the site and starts of the web app. Site and privacy page say "Dein Stammbaum verlässt nie dein Gerät" and list both. Checked in a browser with a production build: what a report holds (a request caught on its way), the switch, no request without an address for reports. Source maps go to Sentry from published builds once `SENTRY_AUTH_TOKEN` is set. **Open:** reports from Rust and from workers. Not checked: a published desktop build, the live count.

## The app by keyboard (D-79)

One catalog of keys (`keys/catalog.ts`) feeds the keys, tooltips, the palette ("Auf dieser Seite"), the overview behind `?` and the desktop menu "Eintrag". "G, then …" goes to a section, `/` searches a list, Escape steps back, F6 moves between regions, Shift+F10 opens a context menu; single keys can be switched off. Checked in a browser with the demo family (Chromium, de-DE, 1400 px): G P, `/` and Arrow Down into the list, arrows and E and Escape on a profile, the palette, the overview, 1/2/3 on the tree, F6. Keys are shown when asked for (2026-12-09): `KeyTip` tooltips on every control with keys, badges (and the sidebar's keys) while Cmd/Ctrl is held, a quiet line of the tree's keys while the keyboard is on the canvas, the `/` hint in empty search fields, a keyboard button in the sidebar's foot. Not checked: the desktop menu on macOS and Windows, a screen reader, Safari.

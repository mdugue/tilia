# Urahn — Agent Guide

Local-first genealogy suite. Bun workspaces monorepo:

| Workspace | Role |
| --- | --- |
| `packages/core` | Platform-independent domain: Drizzle SQLite schema + migrations, HistoricalDate, phonetics, kinship, sanity checks, GEDCOM 5.5.1/7.0, GEDZIP, `.urahn` archives, ports |
| `packages/ui` | Shared React 19 frontend (`@ui-sdk/react`, Tailwind, ELK worker, i18n DE/EN/ES/FR/PT) |
| `apps/web` | Vite PWA; SQLite WASM in OPFS (worker), File System Access bridge |
| `apps/desktop` | Tauri v2 shell; own `rusqlite` commands for the database (ADR 006), `plugin-fs` / `plugin-dialog` adapters |
| `apps/site` | Public site at urahn.app (the web app lives at app.urahn.app): static pages in DE/EN with the desktop downloads, built by a Bun script without dependencies; see its README and `docs/RELEASING.md` |
| `apps/video` | Tutorial videos: Playwright records the web app with the demo family (`scripts/record.ts`), Remotion builds the video around it; see its README, the `tutorial-videos` skill and the `remotion-*` skills |

**After a context reset read this file, then `PROGRESS.md`, then `docs/DECISIONS.md` and `docs/adr/`.**

## Who works with Urahn (applies to every concept)

Urahn is made for large families too: trees with thousands of members, often kept by someone who does the paperwork for the family and is not in the tree themselves, and passed between people as GEDCOM files. Every view, figure and workflow must still make sense there, not only for one person tracing their own ancestors:

- Think of a tree with 5,000 persons before calling a design done: what a list, a chart or a number shows then, and whether an interaction that works on 48 persons still finds anything.
- The home person ("Startperson") is a convenience, not a centre. Nothing in the genealogy depends on it, so changing it must feel harmless; a view does not need it to work, and the app does not ask the user to be in their own tree.
- What belongs to one person's way of looking at the tree (the home person, what they opened last) is a setting of the app, not part of the data that is passed on.

## RUNTIME BOUNDARY (hard rule, enforced by `packages/core/src/__tests__/architecture.test.ts`)

- **NEVER** import Bun or Node runtime APIs (`bun:sqlite`, `bun:*`, `Bun.file`, `Bun.write`, `node:fs`, any `node:*`, `require`) in `packages/ui`, `apps/web/src`, `apps/desktop/src`, or the production path of `packages/core/src`.
- Allowed only in: `*.test.ts(x)`, `__tests__/`, `packages/core/src/testing/` (the `BunSqliteTestAdapter`), `scripts/`, `apps/web/e2e/`, and tool configs (`vite.config.ts`, `drizzle.config.ts`).
- `packages/core` reaches the outside world only through the async ports in `packages/core/src/ports.ts` (`DatabaseAdapter`, `MediaStoreAdapter`, `ArchiveAdapter`, `MediaDerivativeAdapter`, `UrahnPlatform`).
- `DatabaseAdapter` has no interactive transactions: an atomic unit of work is one `batch([...])`. Build statements with drizzle + `toStatement`, never `BEGIN`/`COMMIT` by hand.
- SQL values crossing a port are `string | number | null` only (no blobs, no booleans, no bigint).
- SQLite 3.54+: no column may be named `rowid`, `oid` or `_rowid_`.
- Primary keys are UUIDv7 (`uuidv7()`); every domain table has `created_at`, `updated_at`, `deleted_at` (soft delete).
- Never connect children to parents via columns on `persons`; use `families` / `family_partners` / `family_children`.
- GEDCOM: nothing an import reads is dropped, and import → export → import yields the same tree (ADR 003). Use the structure the target version has before a `_TAG` of our own; a new tag the exporter writes gets its entry in `apps/site/src/gedcom.ts` (ADR 012).
- Dates are `HistoricalDate` values (canonical string + `date_sort_min/max` Julian Day Numbers), never bare ISO dates.
- Schema changes: edit `packages/core/src/schema/*`, then `bun run --filter @urahn/core db:generate` (drizzle-kit 1.0 writes `drizzle/<time>_<name>/migration.sql` with its `snapshot.json`; the script then regenerates `src/db/migrations.generated.ts`). Never edit, rename or delete an already committed migration: a database remembers it by its id. `bunx drizzle-kit check` (in `packages/core`) tells whether two branches added migrations that do not fit together.
- Every user-visible string goes through i18n (`packages/ui/src/i18n`). German is the source language; `en`, `es`, `fr` and `pt` must carry the same keys (`i18n/__tests__/locales.test.ts` fails on a gap), so a new key is written in all five. Wording per language: Spanish neutral with "tú", French with "vous", Portuguese Brazilian with "você". The list of languages is `LOCALES` in `packages/core/src/locale.ts`; adding one means that entry plus everything TypeScript then reports (date words, sanity texts, a kinship terminology, a `locales/<code>` folder, its name and loader in `i18n/index.ts`).

## Commands (all must exit 0 before a commit)

- `bun fmt --check` (runs oxfmt via the `fmt` script; `bun fmt` fixes)
- `bun check` (TypeScript, all workspaces via project references)
- `bun run lint` (oxlint, type-aware)
- `bun test`
- `bun run --filter @urahn/web build`, `bun run --filter @urahn/desktop build`
- `cargo check --manifest-path apps/desktop/src-tauri/Cargo.toml`
- All at once: `bun run gates`
- End-to-end tests of the web app: `bun run e2e` (builds, then about a minute). Not part of the gates; CI runs them in a job of their own. Run them before a commit that changes what a user can do in the UI.

Pull request titles and commit messages follow Conventional Commits (`feat: …`, `fix: …`, else `docs`, `refactor`, `test`, `build`, `ci`, `chore`, `style`, `perf`, `revert`); the check "Pull request title" fails otherwise. `feat` and `fix` are what a user notices: their text after the colon goes into `CHANGELOG.md` and decides the next version, so write it for a user, fill "For users" in the pull request template, and give it its German line in `apps/site/src/content/changes-de.ts` under the pull request's number (the page "Neu in Urahn" on the site). Each version gets a story in five languages before its release, which tells it on the site and in the release notes (`docs/RELEASING.md`, "The story of a version"). Never set a version or edit `CHANGELOG.md` outside the release pull request (`docs/RELEASING.md`).

Texts of the public site (`apps/site`) follow the `writing-site-texts` skill (`.claude/skills/writing-site-texts`): written by a person, checked facts, no wording that sounds machine-made (`apps/site/src/__tests__/wording.test.ts`). Which page answers which search term is in `apps/site/docs/keywords.md`.

Lint gotchas: every `.ts` file must belong to a tsconfig `include` (otherwise type-aware oxlint hangs); functions returning promises must be `async`; no `then(a, b)`; tests live next to the code in `__tests__/` and use `bun:test`.

## End-to-end tests (`apps/web/e2e`, ADR 011)

`bun test` drives the production build in headless Chromium through Playwright. Each test gets its own browser context with a copy of the demo family, imported from an archive (`?e2e=<fixture>`). **Before writing or repairing one, follow the `e2e-tests` skill** (`.claude/skills/e2e-tests/SKILL.md`). The short form:

- A change to something a user can edit comes with an e2e test, in the file of its record (`person-edit`, `person-relatives`, `family-edit`, `place-edit`, `source-edit`, `media-edit`, `tree-edit`, `edit-sessions`, `history`, `project`, `views`, `keyboard`, `scale`).
- Data comes from the demo family, found by name (`app.demo.personId("Sabine Wolf")`); nothing is clicked together first, and no test relies on another.
- Elements by role and exact name (`harness/query.ts`), texts by i18n key (`t("common:actions.save")`). No test ids, no `waitForTimeout`, no `.skip`, no retries.
- After anything that navigates, expect the title of where it lands. Saved means a page opened anew shows it (`app.reopen()`); `app.reload()` only where data must outlive the session.
- One file: `bun run e2e:only person-edit`; by name: `bun run e2e:only -t "…"`; a failed test leaves its page in `apps/web/e2e/.artifacts/`.
- `apps/web/src/e2e-hook.ts` is the only test code in the app. Do not add test switches elsewhere.

---

# Ultracite Code Standards

This project uses **Ultracite**, a zero-config preset that enforces strict code quality standards through automated formatting and linting.

## Quick Reference

- **Format code**: `bunx ultracite fix`
- **Check for issues**: `bunx ultracite check`
- **Diagnose setup**: `bunx ultracite doctor`

Oxlint + Oxfmt (the underlying engine) provides robust linting and formatting. Most issues are automatically fixable.

---

## Core Principles

Write code that is **accessible, performant, type-safe, and maintainable**. Focus on clarity and explicit intent over brevity.

### Type Safety & Explicitness

- Use explicit types for function parameters and return values when they enhance clarity
- Prefer `unknown` over `any` when the type is genuinely unknown
- Use const assertions (`as const`) for immutable values and literal types
- Leverage TypeScript's type narrowing instead of type assertions
- Use meaningful variable names instead of magic numbers - extract constants with descriptive names

### Modern JavaScript/TypeScript

- Write functions as arrow functions assigned to `const`, and define them above where they're used
- Prefer `for...of` loops over `.forEach()` and indexed `for` loops
- Use optional chaining (`?.`) and nullish coalescing (`??`) for safer property access
- Prefer template literals over string concatenation
- Use destructuring for object and array assignments
- Use `const` by default, `let` only when reassignment is needed, never `var`

### Async & Promises

- Always `await` promises in async functions - don't forget to use the return value
- Use `async/await` syntax instead of promise chains for better readability
- Handle errors appropriately in async code with try-catch blocks
- Don't use async functions as Promise executors

### React & JSX

- Use function components over class components
- Call hooks at the top level only, never conditionally
- When a hook dependency rule fires, first check whether the effect is needed, and whether adding the dependency changes when it runs
- Use the `key` prop for elements in iterables (prefer unique IDs over array indices)
- Nest children between opening and closing tags instead of passing as props
- Don't define components inside other components
- In JSX, work out a multi-way condition in a variable or helper above the `return`, not in a chain of ternaries

### Accessibility

- Use semantic HTML first; add ARIA only when no native element fits
- Provide meaningful alt text for images
- Use proper heading hierarchy
- Add labels for form inputs
- Make anything clickable a `<button>` or a link, so it works from the keyboard; don't add key handlers to a `<div>`
- Use semantic elements (`<button>`, `<nav>`, etc.) instead of divs with roles

### Error Handling & Debugging

- Remove `console.log`, `debugger`, and `alert` statements from production code
- Throw `Error` objects with descriptive messages, not strings or other values
- Use `try-catch` blocks meaningfully - don't catch errors just to rethrow them
- Prefer early returns over nested conditionals for error cases

### Code Organization

- Keep functions focused and under reasonable cognitive complexity limits
- Extract complex conditions into well-named boolean variables
- Use early returns to reduce nesting, and put braces around every `if` body, including a one-line guard
- Use a single ternary for a choice between two values. For three or more outcomes, use early returns or a lookup; never nest ternaries
- Group related code together and separate concerns
- Avoid import cycles; move shared code into a module both sides import
- Don't leave TODO or FIXME comments in new code. For an existing one, do the task, delete it if it's done, or leave it; never reword it to get past the linter

### Security

- Add `rel="noopener noreferrer"` when using `target="_blank"` on links
- Avoid `dangerouslySetInnerHTML` unless absolutely necessary
- Don't use `eval()` or assign directly to `document.cookie`
- Validate and sanitize user input

### Performance

- Avoid spread syntax in accumulators within loops
- Use top-level regex literals instead of creating them in loops, unless the regex has the `g` or `y` flag (a shared one keeps its position between calls)
- Avoid barrel files (index files that only re-export other modules) inside an app; a package's entry point is fine
- Use proper image components (e.g., Next.js `<Image>`) over `<img>` tags

### Framework-Specific Guidance

**Next.js:**

- Use Next.js `<Image>` component for images
- Use `next/head` or App Router metadata API for head elements
- Use Server Components for async data fetching instead of async Client Components

**React 19+:**

- Use ref as a prop instead of `React.forwardRef`

**Solid/Svelte/Vue/Qwik:**

- Use `class` and `for` attributes (not `className` or `htmlFor`)

---

## Testing

- Write assertions inside `it()` or `test()` blocks
- Avoid done callbacks in async tests - use async/await instead
- Don't use `.only` or `.skip` in committed code
- Keep test suites reasonably flat - avoid excessive `describe` nesting

## When Oxlint + Oxfmt Can't Help

Oxlint + Oxfmt will catch most mechanical issues automatically. Focus your attention on:

1. **Business logic correctness** - Oxlint + Oxfmt can't validate your algorithms
2. **Meaningful naming** - Use descriptive names for functions, variables, and types
3. **Architecture decisions** - Component structure, data flow, and API design
4. **Edge cases** - Handle boundary conditions and error states
5. **User experience** - Accessibility, performance, and usability considerations
6. **Documentation** - Add comments for complex logic, but prefer self-documenting code

---

Most formatting and common issues are automatically fixed by Oxlint + Oxfmt. Run `bunx ultracite fix` before committing to ensure compliance.

---

## ui-sdk

Before using ui-sdk, follow the `ui-sdk` skill if it's installed, and read `node_modules/@ui-sdk/react/docs/llms.txt`. To build a new component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.

### How Urahn uses ui-sdk

- **Keyboard shortcuts** (D-79): every key is an entry in `keys/catalog.ts` with its name in `shell:commands.*` (all five languages), bound with `useCommand(id, run, { when, label, icon })` from `keys/commands.ts`. From that one call come the key, `aria-keyshortcuts`, the palette's "Auf dieser Seite", the overview behind `?` and, for a record's page, the desktop menu "Eintrag" (`RECORD_MENU`). A header action gets its keys with `command` on its `PageAction`; a button outside a header is a `CommandButton`; keys a component handles itself (a list's rows, the canvas) are named with `useCommandHint`. Show keys with `<Keys command>`, never a hand-written `⌘K`. Keys are shown when someone asks, never standing on a control (D-79): a control with keys wraps itself in `KeyTip`, which names it and its keys in the tooltip and gives it `aria-keyshortcuts` and the `data-keys` badge that holding Cmd/Ctrl shows (`keys/reveal.ts`, the one key listener besides the registry: it only watches a lone modifier and runs nothing). A row that has room for its keys (the sidebar) passes `inline` and shows `<Keys>` only while Cmd/Ctrl is held, taking no room before. Keys stand next to a name for good only where commands are listed: menus, the palette, the overview, a search field's hint. An entry of a `MenuAction` list that has keys names them with `command`; a tree's canvas names its keys at its foot with `keyStrip`. Held keys use `mod`; a single key acts only on a page, rests in fields and when the setting has single keys off; "G, then …" goes to a section. Never Ctrl+N/T/W, Ctrl+Alt, or Alt/Option with a letter; `keys/__tests__/catalog.test.ts` checks this and that no key means two things at once. Plain `useShortcut` only for keys inside a widget of its own (a dialog's own keys). Never add a global `keydown` listener or query the DOM for open popups; the registry already pauses under modal layers and lets Escape close the top layer first. F6 regions are elements with `data-region`.
- **Dialogs opened from elsewhere**: export a `createDialogController<Payload>()` plus an `open…()` function and mount the dialog once in `shell/project-shell.tsx`. To open one from the command palette, set `afterClose` so it opens after the palette has closed.
- **Local storage**: `createLocalStorage(key)` with a small typed helper per file (see `state/history.ts`). No direct `localStorage` calls.
- **Preview features** (D-91): something that is in `main` but not finished stays hidden until a user switches it on under Einstellungen → "Vorschau-Funktionen" (kept on the device, not in the project). The one list is `PREVIEW_FEATURES` in `state/preview-features.ts`. To add one: its id there (kebab-case), `settings:preview.features.<id>.label` and `.hint` in all five languages, and `usePreviewFeature(id)` (or `previewFeatureOn(id)` outside React) wherever it shows: its entry in the sidebar, its routes, its commands and menu entries, so a switched-off feature leaves no trace, not even a key. To finish or drop it, delete the id: TypeScript names every place that still asks, `state/__tests__/preview-features.test.ts` the texts. The settings section shows only while the list is not empty. No other flags, no checks of build mode or address for this. An e2e test of such a feature switches it on in the settings first, as a user would.
- **Persons as links**: use `PersonChip`. Without `onSelect` it is a link with the shared hover card (`components/person-card.tsx`); do not build a second preview. `href` sends the link somewhere other than the profile (on the tree page: to that person's tree). A hand-made trigger of `personCard` calls `endPreview` in its `onClick`, or the preview opens after the link was followed.
- **Persons, shown**: a person reads the same everywhere: portrait (`PersonAvatar`, neutral initials without one), name, the sex dot, lifespan. Only a list that merely offers persons to go on with (the overview's "Weiter, wo du warst", the founders of the lines) leaves out the lifespan (`lifespan={false}` on `PersonChip`). Use `PersonText` (`components/person-text.tsx`) for that line, `PersonChip` for a reference and `PersonLine` in forms; do not put name and dates together by hand. The sex appears only as `SexDot`, directly after the name: no stripes, tinted surfaces or coloured outlines. A person gets a frame (hairline, `rounded-xl`, `bg-elevated`) only where they stand free: on a canvas (tree node, pedigree box, fan slot, kinship path) or as the one card that leads a page (the home person on the overview), never in a list; shadows are for things that float. Selection is the accent outline, the person a view is built around has the accent surface. "Surname, given" only where a list is sorted by name (register, picker). The page of a person is the "Profil" ("Profil anzeigen" / "View profile"); "öffnen" / "open" is for projects, folders, files and other websites.
- **Small to large**: a record that is shown small (a register row, a chip, a card) and has a page opens out of that place and closes back into it (ADR 009, `components/morph.tsx`). Three parts keep their identity: `<Morph part="surface">` around the place itself, `"figure"` around a portrait, `"title"` around the name (`"near-title"` where the name already stands large); each takes the record and the place as `at` (`registerMorph(section, id)` for a register, else `{ section, id, slot }`). Whatever opens the page calls `markMorph` / `markRegister` / `openPerson` first. `PersonChip` with `morphSlot`, `DataTable` with `morphSection` and `RecordPage` with `RecordTitle` do all of this themselves; a new register or a hand-made link follows them. A place that marks must have a surface, and its list must show that place again in its first render on the way back. A plain link to a record is a `MorphLink`. Leaving a record's page for a page that shows the record small (the tree) is `markMorphOn`. On a tree the place is the root person's box in the graph and their head in the panel beside a chart (`treePlace`). What a page loads right after it arrives is set in `startTransition`, or it cuts the transition short. A person link with a place calls `notePreview` on hover and focus, so "Profil anzeigen" in its preview card opens out of the same place. Between the tree variants the persons both show glide across (`views/tree/carry.ts`, `useCarried`); a new variant calls it with its drawing, and with `later` for what should only open once the persons have arrived (the Umfeld's outer rings). Do not add a second shared-element mechanism, and no `view-transition-name` by hand.
- **Show and hide**: `Collapsible` instead of open state plus conditional rendering. Use `render={<li />}` inside lists.
- **Async search**: `useAsyncOptions` instead of a hand-written debounce and request counter.
- **Register search**: every register searches all the text of its records, not only what a row shows. A register says which texts a record has in `views/<register>/search.ts` (one `searchEntry` per record, its texts made with `fact` and `remark` from `lib/search.ts`; what several registers read from the tree is in `lib/search-texts.ts`), runs it with `useRegisterSearch`, filters with `foundRows`, hands the result to `SearchHighlight` and shows `FoundText` under the name: the line that says where the word stands appears only when the row does not show it, and a row whose second line is taken passes that line as its children. Better hits come first (`rank` of `DataTable`, `byRank` in a sort). A new searchable field is one line in that file and, for a new kind of text, an `Origin` with its word in `registers:search.origin`. No second search or filter-by-text of a register's own.
- **Filters** (D-31, D-70): a list that can be narrowed puts views, search and "Filter" into the `toolbar` of `Page`, in that order: `PresetBar`, `SearchField`, `FilterBar` from `components/filters`, with its fields and presets in `views/<register>/filters.ts` and its state in the filter store (`useRegisterFilter`, `useFilteredRows`). No dropdown, segmented control or toggle row of its own for what a filter field can say. How the list is shown (grouping, sorting) is not a filter; it goes in the list's options. The list passes `glideKey` (from `useFilteredRows`, with its sort or grouping) to `DataTable` / `VirtualList` / `useRowGlide`, so rows glide when it is narrowed by a click; never the search text. A figure elsewhere that opens a register narrowed to what it counts sits in a `DrillSource` and calls `markDrill` before it goes (ADR 009). A header button gives up its words on a phone through `ActionLabel`.
- **Long lists**: `VirtualList`, or `useListVirtualizer` for a table or measured rows (`components/data-table`, built on `createVirtualizer` from `@ui-sdk/core`). No second virtualization library. A register passes `findText` (the name or title its row shows), so the browser's find in page also finds rows that are not drawn (D-90); folded text worth finding gets `hiddenUntilFound` on its `CollapsiblePanel`.
- **Order by hand**: a list whose order a person sets is a `SortableList` with `SortableItem`s, each moved by a `SortableHandle` at the end of its row (`components/sortable-list.tsx`, ui-sdk `createReorder`); no up and down buttons.
- **Dropped files**: a place files can be dropped on or pasted into is a `FileDrop` (`components/file-drop.tsx`, ui-sdk File Input); choosing a file goes through the platform's picker (`platform.files`), never a browser file input.
- **Tree views**: anything that pans and zooms sits in `Canvas` (`components/canvas`, built on `createViewport` from `@ui-sdk/core`); content is placed in canvas units inside it. What can be focused on it (a person, a union, a branch handle) is a `CanvasItem`: Tab enters the canvas once and the arrow keys go to the nearest item, up and down row by row (`createRovingFocus` with `spatialMove` and `rowStep`), so no node gets a `tabIndex` or key handler of its own; a handle names its item with `of`. A person on a canvas is a link to their own tree (`useTreeHref`) and a `HoverCardTrigger` of the shared `personCard`, like every other person link; it carries `data-person-id` and the canvas gets `onHold={previewHeld}`, so a resting finger opens the preview on touch. No selection of persons. Nothing beside a variant repeats what its picture shows (ADR 015): over every variant floats the `LifeCard` (`views/tree/life-card.tsx`) with what the picture cannot show (places, pictures, the relation) and the way to the profile; on a narrow screen it is a pill that opens `PersonPanel` in a sheet. It is for reading and changes nothing. An empty part of a picture is drawn as its shape (the Umfeld's ring with its words), not explained in a box. Relatives are added in the tree's edit mode (`views/tree/edit.tsx`): "Bearbeiten" in the header or `E` leads to `#/tree/<mode>/<id>/edit`, which is an edit session like a record's edit page (`useTreeEditSession`, see "Saving"): what is added is a draft that goes along to another person and another kind of tree, Save stores it in one step, Cancel or Escape drops it. Only there the tree shows an empty place wherever a parent, partner, child or sibling can be added (`model/slots.ts` for the graph, the empty slots of fan chart and pedigree, which their scenes leave out while the tree is read), and the Umfeld its places for godparents, witnesses, friends and neighbours (`views/circle/edit.tsx`); a place opens the person search (`openSlot`), which links an existing person or creates one from what was typed. Nothing on a tree changes data outside this mode. What a tree shows beyond its person (opened branches, switches) lives in the address (`TreeLook`), not in a store. A new layout or a new root person is one motion, and its two beats and its clock are `useStaged` and `glide` in `views/tree/glide.ts`; a variant only plans what moves and draws one moment of the way (graph: `layout/motion.ts`, `view/use-motion.ts`; charts: `fan/motion.ts`, `fan/use-chart-motion.ts`, which is why a chart stays mounted when its person changes). Whenever the person a view is built around changes in place, the pressed person keeps their place, the rest glides, and the view then centres the new person (ADR 013; the circle does it in `views/circle/use-circle-motion.ts`); a hard cut is a bug. Do not add CSS transitions on nodes, a `key` that remounts a chart, or a second frame loop. No second pan/zoom implementation and no graph library (ADR 010).
- **Picture regions**: `views/media/region-cropper.tsx` with `regionToPixels` / `regionFromPixels` from `views/media/logic.ts`.
- **Styling**: new ui-sdk parts get no per-component visual classes. Adjust defaults once in `packages/ui/src/styles.css` via tokens or `[data-slot=…]` in `@layer components`. Motion takes `--urahn-ease` and one of three lengths, `--urahn-quick` (hover, press, a colour), `--urahn-fade` (appearing in place) or `--urahn-glide` (moving, resizing); no milliseconds of their own (D-87).
- **Questions**: `confirm` from `lib/confirm.ts`, never straight from ui-sdk; the desktop app answers with a system dialog. In the browser the shell's own dialog asks (`shell/confirm-dialog.tsx`): Cancel is quiet and focused first, the agreeing button is filled, red with `destructive`. Texts are plain strings. Pass `destructive: true` when agreeing deletes or discards something. The title is the question with the record's name; the description says in one or two short sentences what else changes and what stays, with real numbers (no "0 events", no "(1)"), and is left out when there is nothing to add. Do not mention undo.
- **Focus rings**: one ring, set by the `--urahn-ring-*` tokens in `styles.css`; no outline utilities on components. Inside a frame that cuts off its content (a scrolling list, a tile with `overflow-hidden`) or in a dense column, put `data-ring="inset"` on the frame.
- **Texts the shell shows itself** (file dialogs) come from `shellText` (`start:native.*`), never hard-coded English.
- **Record pages**: every record has a register and one page in two states: reading at `#/<section>/<id>`, editing at `…/edit` (D-52); no detail pane beside a list, no separate edit form, and no fields that save from the read state. A section's view picks the page with `useRecordRoute(section)` and shows `RecordMissing` for a dead link. The page is `RecordPage` (`components/record-page.tsx`): it builds the header (reading: pager, own actions, Delete, Edit; editing: Cancel and Save with the count of changes), registers `E`, the arrow keys, Cmd/Ctrl+Backspace, Cmd/Ctrl+S and Escape, and asks before changes are dropped. Its body is the same markup in both states, and a state must not push what follows it around: a value and its field share one box, rows keep their height, and what only the edit state offers (ways to add something) stands in one line at the end of its block. What still changes height is animated: every block that stands directly in the page is a `RecordBlock` (a `RecordSection` is one; wrap a head yourself), which glides and cross-fades between the states (ADR 009). Events in order are a `Timeline` (`components/timeline.tsx`: `TimelineList`, `TimelineMark`, the `TIMELINE_*` columns), the same rows for reading and editing; do not build a second list of dated rows. Media are `MediaTile`s in a `MediaRail` (`components/panels/media-gallery.tsx`) in both states: what can be done to a file lies over its tile (`controls`), a line under it is `below`, and files are added in `MediaAdd` at the end of the row. The body is built from `RecordSection`, `Facts` / `Fact` and the fields of `components/record-field.tsx` (`TextValue`, `ChoiceValue`, `DateValue`: text while reading, a control while editing; ask `useEditing()` only where the two states differ in more than that). **Everything done while editing is a draft.** The page's own fields come from `useDraft`, rows edited in place (citations, place names, events) from `useRowEdits`, and both go to `RecordPage` as `fields` (`mergeFields`, with `problem` for what keeps the page from being saved; Save is never disabled). Actions (add a child, remove a link, a dialog's "Übernehmen") call `change` from `lib/run.ts` as everywhere else: while a page is edited, `mutate` records what the command would write (`DraftTx` in core) and the tree shows it as an overlay, so `useSnapshot()` already holds the draft and `useStoredSnapshot()` what is saved. Save writes all of it in one undoable step, Cancel drops it. A removed row stays as a `GoneRow` (`useGone`) until the page saves; `useRowState` marks new and changed rows. What belongs to a value but is rarely needed (the parts of a name, a further name) unfolds in place under it as fields of the same draft (`Collapsible`, `views/person/record/names.tsx`); it does not open a dialog with an "Übernehmen" of its own. Nothing a record holds hides behind two steps (ADR 013): no dialog with an "Übernehmen" reached through an unfolding; the people at an event are rows under the event (`EventPeopleEdit`) and are read under it (`EventPeopleLine`). An event is edited in the life of each of its principals (ADR 014): on a person's edit page every event they are a principal of is an `EventEditRow`, the events of their unions too (it names the partner, since a change holds for both), and the family page shows the same row; what the person only attended and what happened to relatives stays context. A row can do the same everywhere (fields, people, citations); a new event is added with `change(addEvent)` so its people follow before Save; fields go through `useRowEdits(EVENT_ROWS)`. Events get no page and no register of their own. Where something must stay folded away, its trigger names what is behind it (a count, the first names), never a bare "Details" or "… mehr". Delete is offered only in the read state (`deleteRecord(kind, id)` from `record-actions.ts`). A person is chosen in the person search (`FamilyLinkDialog`, `PersonPickerDialog`), whose last entry creates a person from what was typed (`onCreate`, `nameFromText`); do not offer "new" and "existing" as two menu entries. The page for a new person (`views/person/edit`) is still a form of its own in `EditFrame`; what is written on it is a draft as well (`useOpenDraft`). A register reports the order it shows with `rememberOrder` and keeps search and filters that should survive the way back in `createListState` (`state/lists.ts`), which forgets them with the project.
- **Saving**: there are two kinds of places, and nothing in between. Where nothing is edited, an action is stored at once and is one step of the change history: creating in a dialog, deleting after the question, an import, the settings, the home person. At an address that ends in `/edit` nothing is stored before Save: the page runs `useEditSession` (`components/edit-session.tsx`), which opens the draft, gives the header Cancel and Save, and asks before changes are dropped; the line under the title counts the changes. No page gets a save button, a "Fertig" or a draft of its own. Whatever writes there goes through `mutate` / `change` and so joins the draft. A file is taken in with `useTakeIn` (`views/media/take-in.ts`): its bytes are kept at once, its row is part of the draft, and the bytes of a dropped draft are removed again. Reading a file in takes a while: Save waits for it (`whileFilesArrive` around the work, `settlePage` before Save reads the page), and a file whose page was cancelled meanwhile is let go instead of written (`draftSession`). What a page does once the file is there goes by the draft as it is then (`patch` with a function), not as it was when the file was picked. Where a page takes such a file off again, it lets go of it (`unlinkMedia` in `components/panels/link-media.ts`, `letGoOfFile`), so Save stores no file that nothing shows. A link between a file and a record is removed with `removeMediaLink` (core), which also takes the portrait from a person whose portrait the file was; the person page plans both itself (`effectivePortrait`), so its count of changes shows them. A link to a record the page itself added asks to save first and leads there after (`confirmLeaving` in `components/edit-page.tsx`); it must not offer to drop the changes, which would drop the record. No field writes when it unmounts: by then the draft is closed and `mutate` would store at once. A field that keeps its text to itself hands it over when it is left, and Save and Cancel leave it first (`settleFields`). What cannot wait in a draft asks `storesNow()` first and is refused there (deleting a record, undo and the change history, the home person, a playback copy). Cmd/Ctrl+Z on an edit page steps back through its draft (D-73): state that holds what a page's fields show changes through `useSteppedChange` (`state/draft-steps.ts`), never through a plain `setState`, so each change is a step. Two tests hold this: `packages/ui/src/state/__tests__/draft-boundary.test.ts` lists every way around `mutate` with the files that may take it and why, and `apps/web/e2e/edit-sessions.test.ts` opens every edit address, changes it once, cancels and expects nothing stored. A new edit address gets an entry in both.
- **What goes wrong** (D-64): a failure with a cause the app can name is a `KnownProblemError` with a code (core, `problem.ts`), thrown where the cause is known; never an `Error` with a sentence meant for the user. Its words live in `common:problems.<code>` (title: the state, text: what it means and what to do) and are shown by `run` / `reportFailure` as a toast, or by `StartProblem` as a page when the app cannot start. A new code gets its texts in all five languages. Anything else is shown without its technical text. What concerns where the project is kept (a file or folder that cannot be written) is a state of the backup status with its way out on `BackupCard`, not a toast alone. No red, no "Fehler" / "error" in a title, one way out.
- **Context menus**: `onContextMenu={(event) => openContextMenu(actions, event)}` (`components/context-menu.tsx`) with plain `MenuAction` data, so the system menu and the ui-sdk menu stay the same. Persons: `openPersonMenu(personId, event)`, actions in `personMenuActions`; families, places, sources, media: `recordMenuActions(kind, id)`. Delete flows live in `person-actions.ts` / `record-actions.ts` and are shared by page and menu.
- **Words of genealogy** explained in place: a title that is a term of the lexicon on urahn.app (`apps/site/src/content/glossary-*.ts`) gets `term` (`Section`, `RecordSection`, `KinGroup`, a `Figure`), which adds a quiet "i" (`components/term-hint.tsx`): the meaning in two or three sentences from `glossary:terms.<id>` and a link to the lexicon. A new term is its anchors in `lib/glossary.ts` and its text in all five languages; `lib/__tests__/glossary.test.ts` checks it against the site. Nothing is fetched, and no word gets more than one "i" per page.
- **Long work**: wrap it in `asLongWork`, or call `reportLongWork` / `endLongWork` (`lib/long-work.ts`); the desktop app shows it on the app icon and notifies at the end.
- **System habits**: no platform checks in components. The shell sets `data-platform` on `<html>`; adjust in the "System conventions" block of `styles.css`. Footers with a main button and Cancel carry `data-slot="form-actions"`. Anything that floats takes its radius, surface and edge from the `--urahn-radius-*` and `--urahn-overlay-*` tokens, never a fixed value.
- **Phones** (D-68): a column a page scrolls in carries `urahn-page` (it never pans sideways); heights use `svh` / `dvh`, never `vh`; whatever touches a screen edge keeps clear of it with `env(safe-area-inset-*)`; fields stay at 16 px on touch screens and record values match them. A header that cannot hold its actions beside the title on a phone passes `stack` to `Page` instead of squeezing the title. A phone has no bar above the page: `Page` puts the sidebar switch and the search into its header (`components/phone-nav.tsx`), so every view uses `Page`. A finger does not hover (D-89): a finger sends crossings of its own, and after a touch browsers make up mouse hovers (Safari on iOS with every tap, Chromium when something moves under the place last touched); `watchTouchHover` (`lib/touch-hover.ts`, started once in `App`, the one pointer listener on the window) stops their `pointerover`, `pointerenter` and `pointerout` at the window until a mouse really moves, so hover cards, highlights and marks in JavaScript need no touch check of their own. CSS hover goes through `(hover: hover)`. A preview on touch comes from a resting finger (`onHold`), never from a tap.
- **Nothing from a tree leaves the device** (D-67): no person data goes to any service. Two things do go out, and nothing is added to them without the privacy page (`apps/site/src/content/*`, section "Fehlerberichte" / "Besucherzählung") saying so. Error reports: a failure the app has no words for goes to `reportError` (`lib/error-reports.ts`; `run`, the crash page and the two global listeners call it), never to a Sentry API directly (`lib/error-report-client.ts` is the one file that imports the client). The report is built anew from an allow-list in `lib/error-report-event.ts` (class name, place in the code, version, language, browser), without the message text; a new part of a report is added there, with a line in its test and in the privacy page. No breadcrumbs, replays, tracing, user ids or tags with content. The setting `errorReportsPreference` switches them off. Visits: Vercel Web Analytics counts page views of the site and the start of the web app (`apps/web/src/visits.ts`), never the address after `#`; no custom events with content, nothing in the desktop app.
- **No AI of our own**: Urahn itself never sends person data to an AI model: no assistant, no AI SDK or gateway. This promises what Urahn does, not a guard: a browser agent that the user points at the page can read and click it anyway. So an agent the user brings may later get proper tools through WebMCP `registerTools` (changes through the draft, undo and the sanity checks; no tool hands out the whole tree at once), as a concept of its own once the browser API is stable, behind a setting that is off by default. Until then nothing registers tools. `createAgent` is for tests.

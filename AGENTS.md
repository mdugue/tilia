# Urahn — Agent Guide

Local-first genealogy suite. Bun workspaces monorepo:

| Workspace | Role |
| --- | --- |
| `packages/core` | Platform-independent domain: Drizzle SQLite schema + migrations, HistoricalDate, phonetics, kinship, sanity checks, GEDCOM 5.5.1/7.0, GEDZIP, `.urahn` archives, ports |
| `packages/ui` | Shared React 19 frontend (`@ui-sdk/react`, Tailwind, ELK worker, i18n DE/EN/ES/FR/PT) |
| `apps/web` | Vite PWA; SQLite WASM in OPFS (worker), File System Access bridge |
| `apps/desktop` | Tauri v2 shell; own `rusqlite` commands for the database (ADR 006), `plugin-fs` / `plugin-dialog` adapters |
| `apps/atelier` | Urahn Atelier (Atelier ADR 001): the web app plus agents on a server that search public sources; published at an address of its own; see its README |
| `apps/site` | Public site at urahn.app (the web app lives at app.urahn.app): static pages in DE/EN/ES/FR/PT with the desktop downloads, built by a Bun script without dependencies; see its README and `docs/RELEASING.md` |
| `apps/video` | Tutorial videos: Playwright records the web app with the demo family (`scripts/record.ts`), Remotion builds the video around it; see its README, the `tutorial-videos` skill and the `remotion-best-practices` skill |

**After a context reset read this file, then `PROGRESS.md`, then `docs/DECISIONS.md` and `docs/adr/`.** Working in `packages/ui`: also `packages/ui/AGENTS.md`.

This file and `packages/ui/AGENTS.md` state each rule once, as it holds now, and name its ADR or decision where there is one. `docs/DECISIONS.md` (for Atelier, A-…, `apps/atelier/docs/DECISIONS.md`, its ADRs in `apps/atelier/docs/adr/`) is history: it says why and when, and a later entry may have replaced an earlier one; where the two differ, the rule here wins.

## Who works with Urahn (applies to every concept)

Urahn is made for large families too: trees with thousands of members, often kept by someone who does the paperwork for the family and is not in the tree themselves, and passed between people as GEDCOM files. Every view, figure and workflow must still make sense there, not only for one person tracing their own ancestors:

- Think of a tree with 5,000 persons before calling a design done: what a list, a chart or a number shows then, and whether an interaction that works on 48 persons still finds anything.
- The home person ("Startperson") is a convenience, not a centre. Nothing in the genealogy depends on it, so changing it must feel harmless; a view does not need it to work, and the app does not ask the user to be in their own tree. It is stored in the project, because GEDCOM `_HOME` carries it and a file read in must come out the same (ADR 003, D-86), but it is handled like a preference of the viewer: changing it asks nothing, and an import takes it only when the project has none.
- Everything else that belongs to one person's way of looking at the tree (what they opened last, the switches of a view) is a setting of the app, not part of the data that is passed on.
- Urahn is built to the Genealogical Proof Standard and never asks for it (ADR 016): working carefully is easy, entering only names and dates stays as easy as it is. Every claim that can be entered can be cited where it stands; import, merging and editing never drop a differing value or a citation; nothing is required, and nothing nags (no warnings on every row, no scores). Every new concept says in one sentence what it means for citations, conflicting values and search.

## Hard rules

The runtime boundary (the first two rules) is enforced by `packages/core/src/__tests__/architecture.test.ts`.

- **NEVER** import Bun or Node runtime APIs (`bun:sqlite`, `bun:*`, `Bun.file`, `Bun.write`, `node:fs`, any `node:*`, `require`) in `packages/ui`, `apps/web/src`, `apps/desktop/src`, or the production path of `packages/core/src`.
- Allowed only in: `*.test.ts(x)`, `__tests__/`, `packages/core/src/testing/` (the `BunSqliteTestAdapter`), `scripts/`, `apps/web/e2e/`, and tool configs (`vite.config.ts`, `drizzle.config.ts`).
- `packages/core` reaches the outside world only through the async ports in `packages/core/src/ports.ts`, gathered in `UrahnPlatform`.
- `DatabaseAdapter` has no interactive transactions: an atomic unit of work is one `batch([...])`. Build statements with drizzle + `toStatement`, never `BEGIN`/`COMMIT` by hand.
- SQL values crossing a port are `string | number | null` only (no blobs, no booleans, no bigint).
- SQLite 3.54+: no column may be named `rowid`, `oid` or `_rowid_`.
- Primary keys are UUIDv7 (`uuidv7()`); every domain table has `created_at`, `updated_at`, `deleted_at` (soft delete).
- What belongs to a record is said once, in `packages/core/src/store/relations.ts` (D-153): a new column that names another row is entered there, and deleting (`tx.removeRecord`), import and the shared copy follow. `tx.remove` takes one row and nothing else.
- `date_sort_min/max` are for sorting: an open date ("after 1900") ends there after 25 years. Whether two dates contradict each other is asked of `spanOfEvent` / `yearRangeOf` (`sanity/`), where the open side is infinite.
- Never connect children to parents via columns on `persons`; use `families` / `family_partners` / `family_children`.
- A couple has one family (D-120): a divorce and a second wedding are events of it. Nothing in the UI founds a second family of two persons who are already a couple; where a file brings one, "Prüfung" names it and `mergeFamilies` makes them one.
- GEDCOM: nothing an import reads is dropped, and import → export → import yields the same tree (ADR 003). Use the structure the target version has before a `_TAG` of our own; a new tag the exporter writes gets its entry in `apps/site/src/gedcom.ts` (ADR 012). Every person, family, source, repository, media item and place is written with its identity, `identityOf` (its `UID`, else its id), and the import keeps it (D-105).
- Dates are `HistoricalDate` values (canonical string + `date_sort_min/max` Julian Day Numbers), never bare ISO dates.
- Schema changes: edit `packages/core/src/schema/*`, then `bun run --filter @urahn/core db:generate` (drizzle-kit 1.0 writes `drizzle/<time>_<name>/migration.sql` with its `snapshot.json`; the script then regenerates `src/db/migrations.generated.ts`). Never edit, rename or delete an already committed migration: a database remembers it by its id. `bunx drizzle-kit check` (in `packages/core`) tells whether two branches added migrations that do not fit together.
- A flow that waits (a worker, a lock, a timer, an answer) and has more than two steps is an XState machine with named states, not a set of flags (ADR 018); plain values stay in Zustand stores. `xstate` is pinned to one beta, and no machine uses parallel states.
- Every user-visible string goes through i18n (`packages/ui/src/i18n`). German is the source language; `en`, `es`, `fr` and `pt` must carry the same keys (`i18n/__tests__/locales.test.ts` fails on a gap), so a new key is written in all five. Wording per language: Spanish neutral with "tú", French with "vous", Portuguese Brazilian with "você". The list of languages is `LOCALES` in `packages/core/src/locale.ts`; adding one means that entry plus everything TypeScript then reports (date words, sanity texts, a kinship terminology, a `locales/<code>` folder, its name and loader in `i18n/index.ts`).
- **Atelier is the one exception to the next two rules** (Atelier ADR 001): `apps/atelier` sends person data to public sources and a model, always after a click. What only Atelier has (logic, views, texts, tests) lies in `apps/atelier` and goes into the app through `extendApp` (`@urahn/ui/extension`, A-09); `packages/*`, `apps/web` and `apps/desktop` never import from it or name it as a condition. A place it needs in Urahn is added there as a general one. Its agents write nothing: what they find is taken over by the user, one undoable step with its citation, and names, dates and relatives come from the source, never from the model.
- **Nothing from a tree leaves the device** (D-67): no person data goes to any service. Two things do go out, and nothing is added to them without the privacy page (`apps/site/src/content/*`, section "Fehlerberichte" / "Besucherzählung") saying so. Error reports: a failure the app has no words for goes to `reportError` (`packages/ui/src/lib/error-reports.ts`; `run`, the crash page and the two global listeners call it), never to a Sentry API directly (`packages/ui/src/lib/error-report-client.ts` is the one file that imports the client). The report is built anew from an allow-list in `packages/ui/src/lib/error-report-event.ts` (class name, place in the code, version, language, browser), without the message text; a new part of a report is added there, with a line in its test and in the privacy page. No breadcrumbs, replays, tracing, user ids or tags with content. The setting `errorReportsPreference` switches them off. Visits: Vercel Web Analytics counts page views of the site and the start of the web app (`apps/web/src/visits.ts`), never the address after `#`; no custom events with content, nothing in the desktop app.
- **No AI of our own**: Urahn itself never sends person data to an AI model: no assistant, no AI SDK or gateway. This promises what Urahn does, not a guard: a browser agent that the user points at the page can read and click it anyway. So an agent the user brings may later get proper tools through WebMCP `registerTools` (changes through the draft, undo and the sanity checks; no tool hands out the whole tree at once), as a concept of its own once the browser API is stable, behind a setting that is off by default. Until then nothing registers tools. `createAgent` is for tests.

## Commands (all must exit 0 before a commit)

- `bun fmt --check` (runs oxfmt via the `fmt` script; `bun fmt` fixes)
- `bun check` (TypeScript, all workspaces via project references)
- `bun run lint` (oxlint, type-aware)
- `bun test --parallel` (one worker per core; plain `bun test` runs the files one after another)
- `bun run --filter @urahn/web build`, `bun run --filter @urahn/desktop build`, `bun run --filter @urahn/site build`, `bun run --filter @urahn/atelier build`
- `cargo check --manifest-path apps/desktop/src-tauri/Cargo.toml`
- All at once: `bun run gates`
- End-to-end tests of the web app: `bun run e2e` (builds, then about a minute). Not part of the gates; CI runs them in a job of their own. Run them before a commit that changes what a user can do in the UI.

Pull request titles and commit messages follow Conventional Commits (`feat: …`, `fix: …`, else `docs`, `refactor`, `test`, `build`, `ci`, `chore`, `style`, `perf`, `revert`); the check "Pull request title" fails otherwise. `feat` and `fix` are what a user notices: their text after the colon goes into `CHANGELOG.md` and decides the next version, so write it for a user, fill "For users" in the pull request template, and give it its German line in `apps/site/src/content/changes-de.ts` under the pull request's number (the page "Neu in Urahn" on the site). Each version gets a story in five languages before its release, which tells it on the site and in the release notes (`docs/RELEASING.md`, "The story of a version"). Urahn Atelier has no part in Urahn's versions: a change to it is a pull request of its own that touches only `apps/atelier` and is titled `feat(atelier): …` or `fix(atelier): …` (release-please leaves that folder out, the site that scope); where it needs something in shared code, that is `chore(atelier): …`, or first a pull request for Urahn if its users notice it. Never set a version or edit `CHANGELOG.md` outside the release pull request (`docs/RELEASING.md`).

Everything that goes out (store listings, the site's hero and meta texts, directory entries, social bios and posts, press texts, mails, screenshots and product pictures) follows the `outgoing-voice-and-visuals` skill (`.claude/skills/outgoing-voice-and-visuals`, ADR 017): simplicity first, then "Dein Stammbaum bleibt bei dir: kein Konto, keine Cloud.", the reader never "muss", no technology in a pitch; pictures show details on pastel grounds, at most one full window.

Texts of the public site (`apps/site`) follow the `writing-site-texts` skill (`.claude/skills/writing-site-texts`): written by a person, checked facts, no wording that sounds machine-made (`apps/site/src/__tests__/wording.test.ts`). Which page answers which search term is in `apps/site/docs/keywords.md`.

Lint gotchas: every `.ts` file must belong to a tsconfig `include` (otherwise type-aware oxlint hangs); functions returning promises must be `async`; no `then(a, b)`; tests live next to the code in `__tests__/` and use `bun:test`.

## End-to-end tests (`apps/web/e2e`, ADR 011)

`bun run e2e` (`bun test` under the hood) drives the production build in headless Chromium through Playwright. Each test gets its own browser context with a copy of the demo family, imported from an archive (`?e2e=<fixture>`). **Before writing or repairing one, follow the `e2e-tests` skill** (`.claude/skills/e2e-tests/SKILL.md`). The short form:

- A change to something a user can edit comes with an e2e test, in the file of its record (`person-edit`, `person-relatives`, `family-edit`, `place-edit`, `source-edit`, `media-edit`, `tree-edit`, `edit-sessions`, `history`, `project`, `views`, `lenses`, `full-view`, `poster`, `duplicates`, `keyboard`, `scale`).
- Data comes from the demo family, found by name (`app.demo.personId("Sabine Wolf")`); nothing is clicked together first, and no test relies on another.
- Elements by role and exact name (`harness/query.ts`), texts by i18n key (`t("common:actions.save")`). No test ids, no `waitForTimeout`, no `.skip`, no retries. `bun run lint` checks the suite with eslint-plugin-playwright (D-130).
- After anything that navigates, expect the title of where it lands. Saved means a page opened anew shows it (`app.reopen()`); `app.reload()` only where data must outlive the session.
- One file: `bun run e2e:only person-edit`; by name: `bun run e2e:only -t "…"`; a failed test leaves its page in `apps/web/e2e/.artifacts/`.
- `apps/web/src/e2e-hook.ts` and `apps/web/src/smoke-hook.ts` (loaded in dev or with `?smoke`, for `scripts/smoke.ts`, the WebKit/OPFS storage check) are the only test code in the app. Do not add test switches elsewhere.

---

# Ultracite Code Standards

Where this block and the project rules above differ, the project rules win (D-03 allows `||` on strings, D-64 for errors).

This project uses **Ultracite**, a zero-config preset that enforces strict code quality standards through automated formatting and linting. Oxlint + Oxfmt (the underlying engine) provides the linting and formatting; most issues are automatically fixable. A hook in `.claude/settings.json` runs `bunx ultracite fix --hook` after every Write and Edit.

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

### Framework-Specific Guidance

**React 19+:**

- Use ref as a prop instead of `React.forwardRef`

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

## ui-sdk

Before using ui-sdk, follow the `ui-sdk` skill if it's installed, and read `packages/ui/node_modules/@ui-sdk/react/docs/llms.txt`. To build a new component, also search `packages/ui/node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.

### How Urahn uses ui-sdk

The rules of the shared frontend are in [`packages/ui/AGENTS.md`](packages/ui/AGENTS.md); read it before changing anything in `packages/ui`. It has five groups:

- **Records and saving**: one page per record in two states (D-52), everything done while editing is a draft, "Fertig" and "Verwerfen", going on saves and keeps editing (D-130), files on an edit page, the two tests that guard the draft boundary.
- **Persons and morph**: `PersonChip` and the shared preview, how a person is shown, small to large (ADR 009).
- **Lists**: register search, filters (D-31, D-70), long lists and find in page (D-90), order by hand, dropped files.
- **Trees**: one canvas (ADR 010), its keyboard, the life card (ADR 015), the tree's edit mode, what the address holds, one motion per change (ADR 013).
- **Input and platform**: keys (D-79), dialogs, local storage keys, preview features (D-91), questions, context menus, styling and motion (D-87; the vendor design and motion skills give ideas, the motion tokens and ADR 009 win), focus rings, shell texts, failures (D-64), glossary terms, long work, system habits, phones (D-68, D-89).

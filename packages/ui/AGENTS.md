# @urahn/ui — conventions

Read the root `AGENTS.md` first. Before using a ui-sdk component read its page in `packages/ui/node_modules/@ui-sdk/react/docs/components/<name>.md` (index: `../llms.txt`); never hand-roll a `role=` widget ui-sdk ships.

## Building blocks (use them, do not re-invent)

- **State** `src/state/app.ts`: `useSnapshot()` (read-only `TreeSnapshot`), `mutate((tx) => …)` (one atomic, undoable user action built from `@urahn/core` commands such as `addEvent`, `updateName`, `deletePerson`; refreshes the snapshot), `useApp(selector)`, `setFocusPerson(id)`, `useTreeStore()` (search), `useOpenProject()` / `usePlatform()` (media bytes, files, thumbnails).
- **Routing** `src/state/router.ts`: `useRoute()`, `navigate({ view: "person", id })`, plain `<a href="#/persons">` links. Views take no props.
- **Global dialogs** `src/state/ui.ts`: `openNewPerson()`, `openPalette()`, `openExport()`.
- **Labels** `src/lib/labels.ts`: `useLabels()` → `person(id)`, `lifespan(id)`, `date(dateValue)`, `event(event)`, `place(placeId)`; never format names/dates by hand. Core selectors (`eventsOfPerson`, `parentsOf`, `childrenOf`, `partnersOf`, `birthOf`, `citationsFor`, …) come from `@urahn/core`.
- **Async actions** `src/lib/run.ts`: `await run(async () => …, { success })` → error toast instead of unhandled rejection. Confirm destructive actions with `confirm({ title, description, destructive: true })` from `src/lib/confirm.ts`, see "Questions" in the root guide.
- **Layout** `src/components/page.tsx`: `Page` (title, subtitle, actions, toolbar, `variant="flush"`), `Section`. What has nothing to show says so with `Empty` (`src/components/empty.tsx`, like shadcn: `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, `EmptyContent`); `size="section"` inside a block of a page that shows more. `PersonChip`, `SexDot`, `PersonPicker`, `PlacePicker`, `DateField` (HistoricalDate in/out) in `src/components/`.
- **Responsive** `useIsMobile()` (`src/lib/use-media-query.ts`, < 768px): stack panes, no hover-only actions, 44px touch targets, no horizontal page scroll.

## Rules

- **i18n**: every visible string via `useTranslation("<namespace>")`; add keys to `src/i18n/locales/de/<ns>.ts` AND to every other language folder next to it (`en`, `es`, `fr`, `pt`; same shape, a parity test enforces it). Counted texts use `key_one` / `key_other` and get `count`; languages other than German load on demand, so never import a `locales/<code>` folder directly. Shared vocabulary lives in `domain` (`t("domain:eventType.birth")`, sexes, roles, place/source types, …) and `common` (`t("common:actions.save")`). Only edit your own namespace files.
- **Styling**: Tailwind utilities with the theme tokens `bg-background|surface|elevated|muted|accent-soft`, `text-foreground|muted-foreground|primary|destructive|warning|info`, `border-border`, `bg-sex-m|f|x|u`; ui-sdk parts get their look from `@ui-sdk/core/web.css` (`data-variant="solid" | "ghost"`, red with `data-tone="destructive"`). No hard-coded colours, both light and dark must work. Icons: `lucide-react` with `aria-hidden`; icon-only buttons need `aria-label`.
- **Writes** go through `mutate` + core commands only (`change` from `src/lib/run.ts` when the result is not needed); no SQL in the UI. At an address that is being edited the same call lands in the page's draft, and nothing else may write there: see "Saving" and "Record pages" in the root guide. Compute everything from the snapshot with `useMemo`; lists over ~200 rows use `VirtualList` or `useListVirtualizer` (`src/components/data-table`, built on `createVirtualizer` from `@ui-sdk/core`).
- **Runtime boundary**: no `bun:` / `node:` imports outside tests.
- Components are arrow functions assigned to `const`, never defined inside other components; multi-way JSX conditions are resolved above the `return`.

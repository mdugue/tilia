# ADR 011 — End-to-end tests: `bun test` drives a real browser, the demo family is the fixture

**Status:** accepted · 2026-12-01

**Context.** A note typed on a family page was lost and no test noticed: the unit tests cover the domain and pure UI logic, the two browser smoke tests (`apps/web/scripts`) run on macOS only and walk one path. What a user can edit, across all five kinds of records, had no test. The suite to close that gap has to stay fast as it grows, run in parallel, and take its data from the demo families instead of clicking it together or keeping a second set of dummy records.

**Decision.**

- **Runner: `bun test`.** One runner for the whole repository. Bun 1.4 has what a browser suite needs: `test.concurrent`, `--max-concurrency`, `--parallel` (worker processes) with `--no-isolate`, `--shard` with `--timings`, `--rerun-each`, `--retry`, `-t`. It has no global setup; the harness starts what it needs on first use.
- **Browser: Playwright as a library** (`@playwright/test`, pinned), called from inside `bun test`, with Playwright's own retrying `expect`. Locators by role and name, waiting that is built in, file dialogs, downloads and one browser context per test are what the tests are made of.
- **Target: the production build** (`apps/web/dist`), served by a `Bun.serve` on a free port with the same isolation headers as the real host. No dev server, no mocked storage: SQLite WASM in OPFS, as shipped.
- **Fixture: the demo family, built once, imported per test.** The test process builds each demo tree once with the real core (`createDemoTree`, `createLargeDemoTree`, the SQLite test adapter), packs it as a `.urahn` archive and keeps the snapshot. A page opened with `?e2e=<fixture>` fetches the archive and imports it before the app renders (`apps/web/src/e2e-hook.ts`, a separate chunk that is only loaded with that parameter). Fixtures: `lindner` (the small family), `lindner-media` (the same with its files), `hartmann` (about 3,000 persons), `empty`.
- **Isolation: one browser context per test.** Own OPFS, own local storage, own copy of the family. Tests never share data, so they need no order, no cleanup and no unique names, and all tests of a file run at once.
- **Tests read like a user.** Elements by role and exact accessible name; texts by i18n key (`t("media:links.add")`), resolved through the app's own German bundle; records by the name a reader of the demo knows (`app.demo.personId("Sabine Wolf")`). A result counts when a page that was opened anew shows it.
- **A test fails on anything the user would call broken**: an uncaught error, a `console.error`, a request to another host (blocked and recorded; maps are off).

**Measured** (as of 2026-12-01: 4 cores, headless Chromium, 126 tests in 10 files; the phone views then became one walk, 117 tests, 55 s).

| What | Result |
| --- | --- |
| Browser start, once per worker | 0.4 s |
| Fixture built in the test process | small 0.2–0.5 s, large 1.9 s |
| New context, app started, family imported | 0.6 s (large family 2.5 s) |
| Processor time of one app start | 0.85 s, almost all of it outside the page's main thread (compiling the bundle and SQLite, drawing) |
| A page change inside the app | 0.2 s of processor time with view transitions, 0.09 s without |
| Whole suite, `bun test` as it comes (20 tests at once) | 84 s, tests time out now and then |
| `--parallel` (4 workers × 20) | 58 of 126 tests time out |
| 2 workers × 4 at once | 72 s, stable |
| the same without view transitions and without needless reloads | 60 s; 3 runs in a row (378 tests) without a failure |

Also tried and dropped: recording foreign requests with an event and refusing them in the browser (`--host-resolver-rules`) instead of `context.route`, which switches the HTTP cache off. No difference (55 s both ways), so the simpler `route` stays.

`Bun.WebView` was tried as the driver, too: it works on Linux with a Chromium path, is no faster per test (0.8 s) and has no role queries, no waiting, no file dialogs and no contexts. It stays where it is, in the smoke script (`apps/web/scripts/smoke.ts`). _The UI smoke test (`ui-smoke.ts`) was removed later (D-93); the e2e suite covers what it walked._

**Consequences / rules.** The working rules are in the `e2e-tests` skill (`.claude/skills/e2e-tests/SKILL.md`); the reasons:

- **The processor sets the pace, not waiting.** Every test starts the whole app. `apps/web/e2e/run.ts` therefore runs two tests per core, one worker per two cores and at most four (a CI runner with two cores gets one); more at once is slower and then flaky. To get faster, shard over machines, do not raise the numbers. CI does: a runner has two cores and needed 3 min 17 s for the suite alone, so the job runs as three shards (`--shard=i/3 --timings=timings.json`). `apps/web/e2e/timings.json` holds the duration of each file and keeps the shards even; refresh it after adding a file with `bun run e2e:only --timings=timings.json --update-timings`.
- **View transitions are off in the tests** (the harness removes `document.startViewTransition`, as in a browser that has none); one test walks every view with them on. They doubled the cost of each page change.
- **A reload is not the proof of saving.** The app reads the whole project from the database after every write, so a page opened anew shows what is stored: the read page after Save, or `app.reopen()`. `app.reload()` costs half a second and is kept for one test per kind of record and for what lives outside the database (settings, undo history, imported files).
- **Going where the page already is throws.** Setting the address it has changes nothing. Nine tests "opened the edit page again" that way and checked the form they had just filled; the review found seven, the guard in `app.goto` the other two.
- **`reopen` waits for the page in between.** Two route changes in a row are one for React; the page would never be left and a form's memory would pass for stored data.
- **A check of the suite itself:** with `E2E_AMNESIA=1` a reload wipes the storage. Every test that relies on a reload must then fail. The first run found a test that ended in the state it began in (attach a citation, detach it, find none).
- **Exact names.** Playwright matches names as substrings: "Anna Lindner" also finds the heading "Anna Lindner bearbeiten", and a test passed while the save was still running. The harness' queries are exact; a name that goes on (a count, a hint) is matched from its start.
- **After something that navigates, wait for where it lands** before the next step. The app goes back in the history after some saves; a route set in that moment loses.
- **"Not there" needs "there" first.** `toHaveCount(0)` is true on a page that has not rendered yet. A positive check of the destination comes before it.
- **What is on screen by chance is not asserted**: which branches of a tree are open, which record follows a deleted one. Search for the record, or check the count.
- **Starting the app is not a step of the test.** Until 2026-12-03 a test got its page when the browser had loaded it, and the first `expect` paid for the rest of the start: importing the family, opening the project, reading it from the database. On the runners of the CI that start took 3 s for the small family, 6 s with its files on a slow machine and 8 to 9 s for the large one while three of them started at once, against the 7 s an `expect` has. The tests of the large family and the first ones of `media-edit` failed about every third run, and passed the others with a second to spare. Now a test begins when the app has started (the first page title stands): the start, like `app.reload()`, has a limit of its own (30 s) that takes nothing from the 35 s of the test, and `app.startMs` says how long it took. A start that fails shows the app's own reason and leaves its page behind like any failure. The 7 s are for what a test does.
- **Time budgets** (`scale.test.ts`) are several times what a step takes on a CI runner: a tripwire for work that grows with the tree, not a benchmark. Its tests run one after the other (`e2e.alone`), or they measure each other; the tests of other files still run beside them in the same run. That way the large family starts in 2.4 to 3.5 s on a runner (budget 20 s), its register opens in 0.6 s (9 s) and a save takes 1.7 s (6 s). Almost all of the start is reading the 44,000 rows of the project through SQLite's WebAssembly build (1.0 s on a developer machine, 0.05 s with `bun:sqlite`); the app does the same after every save.
- **No retries.** A flaky test is found with `--rerun-each` and repaired.
- **A key pressed the moment a page stands must work.** "E edits a record and Escape leads back to the list" failed about one CI run in five from 2026-12-09 on (PR 76, 81, 84). Under load it failed locally too: 5 of 30 runs with four processor cores kept busy, 0 of 30 without. The cause was the app, not the test: `useCommand` bound its keys through ui-sdk's `useShortcut`, which registers in a passive effect, so on a busy machine a page could stand a frame before its keys worked, and the second Escape went nowhere. A person pressing quickly loses the key the same way. The keys are now bound in a layout effect (`useBind` in `keys/commands.ts`, the search and list targets in `keys/targets.ts`); after that 0 of 30 under the same load. The method: a loop that goes red (`--rerun-each=30` with the processor kept busy), then one cause at a time, as in the `diagnosing-bugs` skill.
- **The shards are only even when every file has a duration.** `run.ts` refuses `--timings` when a test file has none; `keyboard.test.ts` had run without one for a week.
- **Limits.** Chromium only; the desktop shell is not covered; drag and drop of files and the place map are not tested. The hook `?e2e=` is part of the production bundle as a chunk of half a kilobyte that nothing loads without the parameter; it imports an archive from the page's own origin, which the import dialog can do as well.
- Plain `bun test` leaves the suite out (`bunfig.toml`); `bun run e2e` builds and runs it, CI has its own job.

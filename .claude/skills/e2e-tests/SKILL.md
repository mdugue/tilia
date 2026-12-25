---
name: e2e-tests
description: Writes, repairs and reviews the end-to-end tests of the Urahn web app in apps/web/e2e (bun test driving Chromium through Playwright, with the demo family as fixture). Use when a change adds or alters something a user can edit, when an e2e test fails or is flaky, when asked for browser, Playwright or e2e tests, or before calling a UI change done.
---

# End-to-end tests

One test is one thing a user does and what they then see. It gets a fresh browser context with its own copy of the demo family, so it needs no setup through the UI, no cleanup and no regard for other tests. Why the suite is built this way: `docs/adr/011-e2e-tests.md`.

```ts
import { e2e, expect } from "./harness/e2e";
import { pageTitle, textbox } from "./harness/query";
import { openEditPage, saveRecord } from "./harness/steps";
import { t } from "./harness/text";

e2e("a place is renamed", async (app) => {
  const page = await openEditPage(
    app,
    `/places/${app.demo.placeId("Leipzig")}`,
    "Leipzig"
  );
  await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
  await saveRecord(page, "Leipzig an der Pleiße");

  await app.reopen();
  await expect(pageTitle(page, "Leipzig an der Pleiße")).toBeVisible();
});
```

## Run

|  |  |
| --- | --- |
| `bun run e2e` | build the web app, run everything (about a minute) |
| `bun run e2e:only person-edit` | one file, against the build that is there |
| `bun run e2e:only -t "renamed"` | tests by name |
| `bun run e2e:only --rerun-each=3` | hunt a flaky test (under load, see "When a test is flaky") |
| `E2E_HEADED=1 E2E_SLOW_MO_MS=300 bun run e2e:only -t "…"` | watch one |

The tests run against `apps/web/dist`. After a change to the app, `bun run e2e` (or a build) comes first, or the test sees the old app. A failed test leaves `page.png`, `page.aria.yml` (the accessibility tree: the names to query by) and `url.txt` in `apps/web/e2e/.artifacts/<test name>/`. Read the tree before guessing a locator.

## Where a test goes

One file per kind of record and concern: `person-edit`, `person-relatives`, `family-edit`, `place-edit`, `source-edit`, `media-edit`, `tree-edit` (the tree's edit mode), `lenses` (what goes along between list, tree, map and time), `edit-sessions` (every address ending in `/edit`: one change, Cancel, nothing stored; a new edit address gets a row there), `history` (undo), `project` (settings, welcome, projects, export, import), `views` (every view opens, phone), `keyboard` (keys, the palette, the overview of keys), `scale` (the large family). A new editable thing gets a test in the file of its record; a new kind of record gets a file.

Name a test as a sentence about the app: "a death before the birth is pointed out", not "test date validation".

## Data

- **The demo family is the fixture.** `lindner` by default; `{ fixture: "lindner-media" }` with files, `"hartmann"` for 3,000 persons, `"empty"`. Never create through the UI what the demo already has, and never add test-only records to the demo.
- **Find records by name**: `app.demo.personId("Sabine Wolf")`, `placeId`, `sourceId`, `mediaId`, `familyId(partner, partner)`. No ids in tests. For anything else there is `app.demo.snapshot`.
- **Expected values are written out**, in the test: the text typed, a name from the demo. Never computed with the code under test.
- A test may change and delete whatever it likes. It may not rely on another test.

## Finding things

- By role and **exact** name, through `harness/query.ts`: `button`, `textbox`, `combobox`, `pageTitle`, `region`, `dialog`, `byRole(root, role, name)`. A name that goes on after what you know (a tab with its count): `byRoleStarting`.
- Texts by i18n key: `t("namespace:key", values)`. It throws on a key that does not exist. Literal German only for data (names, what the test types).
- Narrow down by a region, dialog or row before reaching for `.first()`: `button(dialog(page, title), …)`.
- Something has no role or name to find it by? That is a finding about the app. Fix the markup (a label, a `<section aria-labelledby>`), do not add a test id.
- Steps that take several calls live in `harness/steps.ts`: `openRoute` and `openEditPage` (go there and wait for the title; a record keeps its title while it is edited, so the edit state is known by its "Fertig" button, `registers:record.done`), `saveRecord` ("Fertig", then wait for the read state), `cancelEdit` ("Verwerfen", yes to the question, then wait for the read state), `expectChanges` (the count under the title) and `expectNoChanges`, `expectPersons` (the register's count), `askToDelete` (Delete in the header) and `askToDeleteInMenu` ("…", Delete: persons), `discardChanges`, `saveFirst` (yes to "Save your changes?" on the way to a record the page added), `choose` (select and picker), `pickPerson` and `createPerson` (the person search), `clearPicker`, `pickFiles` (file dialog), `saveFile` (download), `fromEventMenu` (an entry of an event row's menu "Mehr zu …"), `fileOnComputer` (a file the app wrote through the save dialog, copied out of the browser) and `changeOnComputer` (that file changed behind the app's back, as another program would), `namesInFolder` (the persons in the project folder of `openApp({ folderDialog: true })`, whose folder picker answers at once with a folder in the browser's storage). Queries beyond the basics: `question` (the app asks before deleting), `menuItem`, `status` (a count), `linkStarting` (a person with their dates), `titleField` (a field in the title of a record's page). The sizes of the demo family are `DEMO_PERSONS` and `DEMO_MEDIA` in `harness/fixtures.ts`. A test on a phone passes `{ viewport: PHONE }` (`harness/app.ts`). A poster in "Gestalten" is painted on a canvas (D-132), so its names are not text of the page: a test that reads or presses a name in the drawing passes `{ drawing: "page" }`, which has the app draw the SVG as it does in a browser without a canvas in a worker; a painted poster is done when its picture says `aria-busy="false"`.

## Waiting and proving

- A test begins with the app started: `e2e` hands over the page once the project is open and its first page stands, and `app.reload()` returns at the same point. Starting has its own limit in the harness (30 s; on a CI runner a start takes two to three seconds, with the large family up to four). A start that fails says why and leaves its page in the artifacts like any failure. The seven seconds of an `expect` are for what the test does, so a first step that times out is a finding, not a slow start.
- Only `await expect(locator)…` waits. No `waitForTimeout`, no `isVisible()` in an `if`, no reading a value and comparing it by hand.
- **After anything that navigates** ("Fertig", "Verwerfen", a link, `app.goto`), first expect the title of where it lands. Then go on.
- **Saved means: a page opened anew shows it.** A record page is the same page before and after Save, so what it shows right after Save may still be what was typed: call `app.reopen()` (leaves and comes back) and assert then, or open the edit state again with `openEditPage`. While a page is edited, the line under its title counts the changes (`registers:record.changes`, `registers:record.noChanges`); a removed row offers `registers:record.restore`. `app.reload()` is for what must outlive the session and has one test per kind of record already; add one only for a new kind of storage.
- **Before "it is gone", show "the page is there"**: a positive expectation on the destination, then `toHaveCount(0)`.
- A change that ends where it began proves nothing at the end. Assert the state in between as well.

## Anti-patterns

| Tell | What is wrong | Instead |
| --- | --- | --- |
| `getByRole("button", { name })` without `exact` | also matches longer names; passes too early | the helpers in `query.ts` |
| `getByText("Speichern")` | breaks when a text is polished | `t("common:actions.save")` |
| `.first()`, `.nth(2)` | whatever is first today | scope by region, dialog, row |
| `waitForTimeout`, `sleep` | slow, and still flaky | `expect` on what should appear |
| `toHaveCount(0)` right after `goto` | true before the page exists | a positive check first |
| `openEdit(app)` a second time to "open the page anew" | the address is the same, nothing happens, the form's memory passes for stored data (`app.goto` throws on it now) | `app.reopen()` |
| `app.reload()` in every test | half a second each, proves no more | the read page, or `app.reopen()` |
| assert on the form that was just filled | shows the form's memory, not the project | a page opened anew |
| a tree's open branches, the record after a deleted one | chance | search for it, or check a count |
| creating a person to test places | slow, and it tests two things | take one from the demo |
| `test.skip`, `--retry`, a longer timeout | hides the flake | `--rerun-each`, find the race |
| a test that needs another to run first | order is not given; all run at once | each test from the fixture |
| `page.evaluate` into the app's state or database | tests the inside | what the user sees |

## Speed

Every test starts the whole app (about 0.9 s of processor time), so the number of tests at once is tied to the cores (`e2e/run.ts`). Keep a test to one start: no second `openApp`, no reload without need, no detour through pages it does not assert on. Do not merge unrelated checks into one test to save a start; a failure should name one behaviour.

A test that takes the time of a step (`scale.test.ts`) is written with `e2e.alone`: the tests of its file then run one after the other, so three large families do not start at once. Tests of other files still run beside it in the same run, which is why a budget is several times the measured step. Everything else stays `e2e`.

## When a test fails

1. Read the message, then `page.aria.yml` and `page.png` in the artifacts folder. A failure on CI leaves them as the artifact `e2e-pages-<shard>` of the run (`gh api repos/<owner>/<repo>/actions/runs/<id>/artifacts`).
2. Decide which it is: the app is wrong (fix the app, the test stays), the test raced (a missing wait for a destination), the locator was loose, or the text or markup changed on purpose (update the test).
3. Never weaken an assertion to get green. A bug that cannot be fixed now is reported, not skipped.

## When a test is flaky

Follow the `diagnosing-bugs` skill: no theory before a loop that goes red.

1. **Collect the failures.** One red run is an anecdote; the failed runs of the last days on CI (`gh api "repos/<owner>/<repo>/actions/runs?status=failure"`, then the logs of the failed e2e jobs) show whether it is one test or many, and since when.
2. **Build the loop.** Most flakes here only show under load, as on a runner with eight tests at once on four cores. Keep the processor busy while the test repeats:
   ```sh
   for i in 1 2 3 4; do (timeout 300 sh -c 'while :; do :; done' &); done
   bun run e2e:only keyboard -t "Escape leads" --rerun-each=30
   ```
   A test that fails 5 of 30 times is debuggable; aim for that rate before reading code.
3. **Ask the app first.** A step that works when a person waits but not when the test acts at once is often the app's own race, and a quick person hits it too. Known one: anything bound in a passive `useEffect` (keys, the targets of `/` and Arrow Down) works a frame after the page stands; bind it in a layout effect (`useBind` in `keys/commands.ts`). Repair the app; do not add a wait to the test.
4. **Show the repair with the same loop**: 0 of 30 under the same load, and the test fails again when the repair is taken out.

## Further skills

Two general skills are installed beside this one (`skills-lock.json`): `diagnosing-bugs` (Matt Pocock) for the method above, and `playwright-best-practices` (Currents) for Playwright's API (locators, assertions, waiting, `debugging/flaky-tests.md`). That one is written for `@playwright/test` with its config, fixtures and retries; this suite uses the Playwright library under `bun test`. Where they differ, this skill wins: no retries, no `test.skip` or quarantine, no test ids, no `waitForTimeout`, no blocked styles or fonts.

## Before you finish

- [ ] The new test fails when the behaviour is broken (break it once, or run `E2E_AMNESIA=1 bun run e2e:only <file>` for tests that rely on a reload: they must fail).
- [ ] `bun run e2e:only <file> --rerun-each=3` is green.
- [ ] A new test file has its duration in `timings.json` (`bun run e2e:only --timings=timings.json --update-timings`); CI refuses to shard without it.
- [ ] `bun run e2e` is green; `bun check` and `bun run lint` cover the test files too.

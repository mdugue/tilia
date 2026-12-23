---
name: verify
description: Runs Urahn for real and looks at a change in the browser, beyond the unit tests. Use before calling a change done, before a commit that changes what a user sees or can do, and when asked to verify, try out or show that something works.
---

# Verify a change

`scripts/check.sh` says that the code builds and the unit tests pass. This skill is for the question it cannot answer: does the change do, in the running app, what was asked for?

## 1. The checks

```sh
bash scripts/check.sh
```

It must exit 0. If it fails for a reason outside the change (a dependency that cannot be fetched, a missing tool), say so and stop; do not work around it.

## 2. The app, in a browser

The web app runs without a server of its own and brings a demo family, so nothing has to be set up.

- **Through the end-to-end harness** (headless, works in a cloud session). `bun run e2e` builds the app and runs every test; after a build, `bun run e2e:only <file>` or `bun run e2e:only -t "<name>"` runs a part. Each test starts with its own copy of the demo family. A change to something a user can edit needs its own test (the `e2e-tests` skill says where and how); run that test and the file it is in.
- **By eye.** `bun run dev:web` serves the app at http://localhost:5173; "Beispielfamilie ansehen" on the start page opens the demo family. With Playwright, take a picture of the page the change is on and look at it; a failed e2e test leaves `page.png` and `page.aria.yml` in `apps/web/e2e/.artifacts/<test name>/`.

Look at the change where it is hard: in the demo family and, for lists, charts and counts, in a large tree (`bun run e2e:only scale`).

## 3. What CI checks and this does not

- The desktop shell: `cargo test` on Linux, and `cargo check` on macOS and Windows when `apps/desktop/src-tauri` changed. A change under `apps/desktop/src-tauri` is verified only once CI has run.
- The whole end-to-end suite in three shards.

## Report

Say what was run and what was seen: the commands with their exit codes, the tests by name, and for a look by eye the page and what it showed. What was not run is named as not run.

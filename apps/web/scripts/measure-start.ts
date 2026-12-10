// Measures how long the web app takes to start with a demo family: from
// the request for the page until its first title shows. Needs a build
// (`bun run --filter @urahn/web build`). Usage:
//
//   bun scripts/measure-start.ts [fixtures] [runs]
//   bun scripts/measure-start.ts lindner,hartmann 5
//
// Every run gets a browser profile of its own on disk. A private window
// (what `browser.newContext()` gives, and so the e2e suite) keeps the
// browser's storage in memory, where each read of a database page costs
// about a hundred times as much: numbers from there say little about a
// start on a real computer.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "@playwright/test";
import type { Page } from "@playwright/test";

import { isFixtureName } from "../e2e/harness/fixtures";
import { serverOrigin } from "../e2e/harness/server";

const RELOADS = 3;
const START_TIMEOUT_MS = 60_000;

const fixtures = (Bun.argv[2] ?? "lindner,hartmann").split(",");
const runs = Number(Bun.argv[3] ?? 5);

/** Milliseconds until the page shows its first title. */
const timeStart = async (
  page: Page,
  load: () => Promise<unknown>
): Promise<number> => {
  const begun = performance.now();
  await load();
  await page
    .getByRole("heading", { level: 1 })
    .first()
    .waitFor({ timeout: START_TIMEOUT_MS });
  return performance.now() - begun;
};

const ms = (value: number): string => `${Math.round(value)} ms`;

const median = (values: readonly number[]): number => {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

const measure = async (
  origin: string,
  fixture: string
): Promise<{ first: number; again: number[] }> => {
  const profile = await mkdtemp(path.join(tmpdir(), "urahn-start-"));
  const context = await chromium.launchPersistentContext(profile, {
    locale: "de-DE",
    serviceWorkers: "block",
  });
  try {
    const page = context.pages()[0] ?? (await context.newPage());
    // The first start imports the family into the browser first.
    const first = await timeStart(
      page,
      async () => await page.goto(`${origin}/?e2e=${fixture}#/`)
    );
    const again: number[] = [];
    for (let reload = 0; reload < RELOADS; reload += 1) {
      // oxlint-disable-next-line no-await-in-loop -- one start after the other
      again.push(await timeStart(page, async () => await page.reload()));
    }
    return { again, first };
  } finally {
    await context.close();
    await rm(profile, { force: true, recursive: true });
  }
};

const origin = await serverOrigin();
for (const fixture of fixtures) {
  if (!isFixtureName(fixture)) {
    throw new Error(`Unknown fixture: ${fixture}`);
  }
  const firsts: number[] = [];
  const agains: number[] = [];
  for (let run = 0; run < runs; run += 1) {
    // oxlint-disable-next-line no-await-in-loop -- runs must not overlap
    const { again, first } = await measure(origin, fixture);
    firsts.push(first);
    agains.push(...again);
  }
  console.log(
    `${fixture}: first start ${ms(median(firsts))}, start again ${ms(median(agains))} (median of ${runs} runs)`
  );
}
process.exit(0);

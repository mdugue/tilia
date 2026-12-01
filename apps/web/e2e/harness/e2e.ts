// The test function of this suite. `e2e(name, body)` opens the app with a
// fresh, seeded project, hands it to the body and closes it again; on a
// failure it leaves a screenshot and the accessibility tree behind.
import { test } from "bun:test";
import { setTimeout as wait } from "node:timers/promises";

import { expect as playwrightExpect } from "@playwright/test";

import { ACTION_TIMEOUT_MS, openApp } from "./app";
import type { App, AppOptions } from "./app";

/** Whole-test budget; a healthy test needs one to three seconds. */
const TEST_TIMEOUT_MS = 45_000;
/** What is left of it after opening the app and before the screenshot. */
const BODY_TIMEOUT_MS = 35_000;

/**
 * Playwright's `expect`: on a locator it retries until the page gets there
 * (`await expect(locator).toBeVisible()`), so no test needs a sleep.
 */
export const expect = playwrightExpect.configure({
  timeout: ACTION_TIMEOUT_MS,
});

type Body = (app: App) => Promise<void>;

/**
 * Ends a test shortly before `bun test` would: a test that is cut off
 * from outside leaves no screenshot and never closes its browser context.
 */
const withDeadline = async (work: Promise<void>): Promise<void> => {
  const finished = new AbortController();
  const late = async (): Promise<never> => {
    await wait(BODY_TIMEOUT_MS, undefined, { signal: finished.signal });
    throw new Error(`The test did not finish within ${BODY_TIMEOUT_MS} ms.`);
  };
  try {
    await Promise.race([work, late()]);
  } finally {
    finished.abort();
  }
};

// oxlint-disable-next-line no-control-regex -- ANSI colour codes
const ANSI = /\u001B\[[0-9;]*m/gu;
const isOwnFrame = (line: string): boolean =>
  line.includes("/e2e/") && !line.includes("/harness/e2e.ts");

/**
 * Playwright's errors carry colour codes, the matcher's internals and
 * frames from inside the library. What a reader needs is the message, the
 * line of the test and where the screenshot went.
 */
const readable = (
  error: unknown,
  problems: string[],
  artifacts: string | null
): Error => {
  if (!(error instanceof Error)) {
    return new Error(String(error));
  }
  const seen =
    problems.length > 0
      ? `\n\nWhile the test ran:\n${problems.map((problem) => `- ${problem}`).join("\n")}`
      : "";
  const where = artifacts
    ? `\n\nScreenshot and accessibility tree: ${artifacts}`
    : "";
  const clean = new Error(
    `${error.message.replaceAll(ANSI, "")}${seen}${where}`
  );
  clean.name = error.name;
  const frames = (error.stack ?? "").split("\n").filter(isOwnFrame);
  clean.stack = [`${clean.name}: ${clean.message}`, ...frames].join("\n");
  return clean;
};

const run = async (
  name: string,
  options: AppOptions,
  body: Body
): Promise<void> => {
  const session = await openApp(options);
  try {
    await withDeadline(body(session.app));
    expect(session.problems, "errors while the test ran").toEqual([]);
  } catch (error) {
    const directory = await session.capture(name).catch(() => null);
    throw readable(error, session.problems, directory);
  } finally {
    await session.close();
  }
};

interface E2e {
  (name: string, body: Body): void;
  (name: string, options: AppOptions, body: Body): void;
}

/**
 * One end-to-end test. Tests of a file run concurrently, each in its own
 * browser context with its own copy of the demo family.
 */
export const e2e: E2e = (
  name: string,
  second: AppOptions | Body,
  third?: Body
): void => {
  const options = typeof second === "function" ? {} : second;
  const body = typeof second === "function" ? second : third;
  if (!body) {
    throw new Error(`Test "${name}" has no body.`);
  }
  test.concurrent(
    name,
    async () => {
      await run(name, options, body);
    },
    TEST_TIMEOUT_MS
  );
};

// The test function of this suite. `e2e(name, body)` opens the app with a
// fresh, seeded project, hands it to the body and closes it again; on a
// failure it leaves a screenshot and the accessibility tree behind.
import { test } from "bun:test";
import { setTimeout as wait } from "node:timers/promises";

import { expect as playwrightExpect } from "@playwright/test";

import { ACTION_TIMEOUT_MS, openApp, START_TIMEOUT_MS } from "./app";
import type { App, AppOptions } from "./app";

/** What a test may take once the app has started; a healthy one needs one to three seconds. */
const BODY_TIMEOUT_MS = 35_000;
/** For the screenshot of a failure and for closing. */
const RESERVE_MS = 10_000;
/**
 * The limit `bun test` gets. The start has its own share of it, so a slow
 * start is reported as one and takes nothing from the test.
 */
const TEST_TIMEOUT_MS = START_TIMEOUT_MS + BODY_TIMEOUT_MS + RESERVE_MS;
const CAPTURE_TIMEOUT_MS = 6000;

/**
 * Playwright's `expect`: on a locator it retries until the page gets there
 * (`await expect(locator).toBeVisible()`), so no test needs a sleep.
 */
export const expect = playwrightExpect.configure({
  timeout: ACTION_TIMEOUT_MS,
});

type Body = (app: App) => Promise<void>;

/**
 * Gives `work` this long. A test that `bun test` cuts off from outside
 * leaves no screenshot and never closes its browser context, so the
 * harness ends it first.
 */
const within = async <T>(
  ms: number,
  what: string,
  work: Promise<T>
): Promise<T> => {
  const finished = new AbortController();
  const late = async (): Promise<never> => {
    await wait(ms, undefined, { signal: finished.signal });
    throw new Error(`${what} did not finish in time.`);
  };
  try {
    return await Promise.race([work, late()]);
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
  const cause = error instanceof Error ? error : new Error(String(error));
  const seen =
    problems.length > 0
      ? `\n\nWhile the test ran:\n${problems.map((problem) => `- ${problem}`).join("\n")}`
      : "";
  const where = artifacts
    ? `\n\nScreenshot and accessibility tree: ${artifacts}`
    : "";
  const clean = new Error(
    `${cause.message.replaceAll(ANSI, "")}${seen}${where}`
  );
  clean.name = cause.name;
  const frames = (cause.stack ?? "").split("\n").filter(isOwnFrame);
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
    await within(START_TIMEOUT_MS, "The start of the app", session.start());
    await within(BODY_TIMEOUT_MS, "The test", body(session.app));
    expect(session.problems, "errors while the test ran").toStrictEqual([]);
  } catch (error) {
    const directory = await within(
      CAPTURE_TIMEOUT_MS,
      "The screenshot",
      session.capture(name)
    ).catch(() => null);
    throw readable(error, session.problems, directory);
  } finally {
    await session.close();
  }
};

interface Define {
  (name: string, body: Body): void;
  (name: string, options: AppOptions, body: Body): void;
}

interface E2e extends Define {
  /**
   * A test that no other test of its file runs beside: for one that takes
   * the time of what it does (`scale.test.ts`), which three large families
   * starting at once would spoil. Other files still run in the other
   * workers (`run.ts`), so it is not alone on the machine.
   */
  alone: Define;
}

const define =
  (register: typeof test.concurrent): Define =>
  (name: string, second: AppOptions | Body, third?: Body): void => {
    const options = typeof second === "function" ? {} : second;
    const body = typeof second === "function" ? second : third;
    if (!body) {
      throw new Error(`Test "${name}" has no body.`);
    }
    register(
      name,
      async () => {
        await run(name, options, body);
      },
      TEST_TIMEOUT_MS
    );
  };

/**
 * One end-to-end test. Tests of a file run concurrently, each in its own
 * browser context with its own copy of the demo family.
 */
export const e2e: E2e = Object.assign(define(test.concurrent), {
  alone: define(test.serial),
});

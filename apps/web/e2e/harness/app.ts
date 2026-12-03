// Opens the web app for one test: a fresh browser context (own storage,
// own OPFS), seeded with a demo family, already on the page under test.
import path from "node:path";

import { chromium } from "@playwright/test";
import type { Browser, BrowserContext, Page } from "@playwright/test";

import { indexFixture, loadFixture } from "./fixtures";
import type { FixtureIndex, FixtureName } from "./fixtures";
import { pageTitle } from "./query";
import { serverOrigin } from "./server";
import { t } from "./text";

const DESKTOP = { height: 800, width: 1280 } as const;
export const PHONE = { height: 844, width: 390 } as const;

export interface AppOptions {
  /** Which demo family the project holds. Default: `lindner`. */
  fixture?: FixtureName;
  /** Hash route to start on, e.g. `/persons`. Default: the overview. */
  route?: string;
  viewport?: { width: number; height: number };
  /**
   * Keeps the browser's view transitions between pages. Off by default,
   * because they double the cost of every page change.
   */
  transitions?: boolean;
}

export interface App {
  page: Page;
  /** Looks up ids in the fixture by name. */
  demo: FixtureIndex;
  /** Goes to a hash route inside the open project, e.g. `/person/<id>`. */
  goto: (route: string) => Promise<void>;
  /**
   * Leaves the page and comes back, so that it is built again from the
   * project. The proof that something was saved: the app reads the whole
   * project from the database after every write, and nothing on a page
   * opened anew is the memory of a form.
   */
  reopen: () => Promise<void>;
  /**
   * Reloads the browser page (about half a second): the proof that data
   * outlives the session. One test per kind of record is enough.
   */
  reload: () => Promise<void>;
}

/** What the harness itself needs of an opened app; tests get `app`. */
export interface Session {
  app: App;
  /** Uncaught errors, `console.error` lines and requests to other hosts. */
  problems: string[];
  /** Writes a screenshot and the accessibility tree; returns the folder. */
  capture: (label: string) => Promise<string>;
  close: () => Promise<void>;
}

const ARTIFACT_DIR = path.join(import.meta.dir, "..", ".artifacts");
const UNSAFE_FILE_CHARACTERS = /[^\p{L}\p{N}]+/gu;
const MAX_LABEL_LENGTH = 80;
/** Clicks, fills and `expect` give up after this long. */
export const ACTION_TIMEOUT_MS = 7000;
const STORAGE_DEFAULTS: Record<string, string> = {
  // No map tiles: tests make no request outside their own server.
  "tilia.maps": "off",
  "tilia.welcome": "never",
};

/** A route with no record on it, to leave a page for. */
const ELSEWHERE = { route: "/settings", title: t("settings:title") };

const setRoute = async (page: Page, route: string): Promise<void> => {
  await page.evaluate((hash) => {
    location.hash = hash;
  }, route);
};

/**
 * A check of the suite itself: with `E2E_AMNESIA=1` a reload forgets
 * everything, so every test that claims something was saved must fail.
 */
const AMNESIA = Bun.env.E2E_AMNESIA === "1";

let browser: Promise<Browser> | undefined;

const launch = async (): Promise<Browser> =>
  await chromium.launch({
    headless: Bun.env.E2E_HEADED !== "1",
    slowMo: Number(Bun.env.E2E_SLOW_MO_MS ?? 0),
  });

const sharedBrowser = async (): Promise<Browser> => {
  browser ??= launch();
  return await browser;
};

const watchProblems = async (
  context: BrowserContext,
  page: Page,
  origin: string
): Promise<string[]> => {
  const problems: string[] = [];
  page.on("pageerror", (error) => {
    problems.push(`Uncaught error: ${error.message}`);
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      problems.push(`console.error: ${message.text()}`);
    }
  });
  await context.route(
    (url) => url.origin !== origin && url.protocol.startsWith("http"),
    async (route) => {
      problems.push(`Request to another host: ${route.request().url()}`);
      await route.abort();
    }
  );
  return problems;
};

const fileLabel = (label: string): string =>
  label
    .replaceAll(UNSAFE_FILE_CHARACTERS, "-")
    .slice(0, MAX_LABEL_LENGTH)
    .replaceAll(/^-|-$/gu, "");

let probeCount = 0;
export const openApp = async (options: AppOptions = {}): Promise<Session> => {
  const fixtureName = options.fixture ?? "lindner";
  const p0 = performance.now();
  const probeNo = probeCount++;
  const [origin, fixture, running] = await Promise.all([
    serverOrigin(),
    loadFixture(fixtureName),
    sharedBrowser(),
  ]);
  const context = await running.newContext({
    locale: "de-DE",
    reducedMotion: "reduce",
    serviceWorkers: "block",
    timezoneId: "Europe/Berlin",
    viewport: options.viewport ?? DESKTOP,
  });
  context.setDefaultTimeout(ACTION_TIMEOUT_MS);
  const p1 = performance.now();
  await context.addInitScript(
    (setup) => {
      for (const [key, value] of Object.entries(setup.storage)) {
        if (localStorage.getItem(key) === null) {
          localStorage.setItem(key, value);
        }
      }
      // Without the save dialog of the system the app saves a file as a
      // download, which a test can wait for and read.
      Reflect.deleteProperty(globalThis, "showSaveFilePicker");
      // Page changes without the browser's view transitions: each one takes
      // pictures of the old and the new page, about half of what a page
      // change costs here. The app then swaps pages at once, as it does in
      // a browser without them.
      if (!setup.transitions) {
        Reflect.deleteProperty(Document.prototype, "startViewTransition");
      }
    },
    { storage: STORAGE_DEFAULTS, transitions: options.transitions === true }
  );
  const page = await context.newPage();
  let problems: string[] = [];
  try {
    problems = await watchProblems(context, page, origin);
    const p2 = performance.now();
    await page.goto(`${origin}/?e2e=${fixtureName}#${options.route ?? "/"}`);
    const p3 = performance.now();
    void (async () => {
      try {
        await page.waitForFunction(
          () => localStorage.getItem("tilia.e2e.seeded") !== null,
          null,
          { timeout: 40_000 }
        );
        const p4 = performance.now();
        await page
          .getByRole("heading", { level: 1 })
          .first()
          .waitFor({ timeout: 40_000 });
        const p5 = performance.now();
        const inside = await page.evaluate(() => {
          const nav = performance.getEntriesByType(
            "navigation"
          )[0] as PerformanceNavigationTiming;
          const res = performance.getEntriesByType(
            "resource"
          ) as PerformanceResourceTiming[];
          return {
            dcl: Math.round(nav.domContentLoadedEventEnd),
            load: Math.round(nav.loadEventEnd),
            now: Math.round(performance.now()),
            resources: res.length,
            lastRes: Math.round(Math.max(...res.map((r) => r.responseEnd))),
            slowest: res
              .map((r) => [
                r.name.split("/").at(-1),
                Math.round(r.startTime),
                Math.round(r.duration),
              ])
              .sort((a, b) => Number(b[2]) - Number(a[2]))
              .slice(0, 3),
          };
        });
        const { loadavg, cpus } = await import("node:os");
        console.log(
          `PROBE pid=${process.pid} #${probeNo} ${fixtureName} start=${Math.round(p0)} prep=${Math.round(p1 - p0)} page=${Math.round(p2 - p1)} goto=${Math.round(p3 - p2)} seeded=${Math.round(p4 - p3)} title=${Math.round(p5 - p4)} gotoToTitle=${Math.round(p5 - p2)} load=${loadavg()[0]?.toFixed(1)} cpus=${cpus().length} ${JSON.stringify(inside)}`
        );
      } catch (error) {
        console.log(
          `PROBE #${probeNo} ${fixtureName} failed: ${String(error).slice(0, 200)}`
        );
      }
    })();
  } catch (error) {
    await context.close();
    throw error;
  }

  const app: App = {
    demo: indexFixture(fixture.snapshot),
    goto: async (route) => {
      // Setting the address it already has changes nothing: the page
      // would stay as it is and pass for one that was opened anew.
      if (new URL(page.url()).hash.slice(1) === route) {
        throw new Error(
          `The page is on ${route} already. To see what was stored, use reopen().`
        );
      }
      await setRoute(page, route);
    },
    page,
    reload: async () => {
      if (AMNESIA) {
        const session = await context.newCDPSession(page);
        await session.send("Storage.clearDataForOrigin", {
          origin,
          storageTypes: "all",
        });
        await session.detach();
      }
      await page.reload();
    },
    reopen: async () => {
      const route = new URL(page.url()).hash.slice(1);
      if (route === ELSEWHERE.route) {
        throw new Error(
          `reopen() leaves the page for ${ELSEWHERE.route} and cannot reopen that page itself; use reload().`
        );
      }
      const heading = await page
        .getByRole("heading", { level: 1 })
        .textContent();
      const title = (heading ?? "").trim();
      await setRoute(page, ELSEWHERE.route);
      // The app must have shown the other page: two route changes in a
      // row are one for React, and the page would never be left.
      await pageTitle(page, ELSEWHERE.title).waitFor();
      await setRoute(page, route);
      // And it must be back: "not there" is true of the other page, too.
      await pageTitle(page, title).waitFor();
    },
  };

  return {
    app,
    capture: async (label) => {
      const directory = path.join(ARTIFACT_DIR, fileLabel(label));
      await page.screenshot({
        fullPage: true,
        path: path.join(directory, "page.png"),
      });
      const tree = await page.locator("body").ariaSnapshot();
      await Bun.write(path.join(directory, "page.aria.yml"), tree);
      await Bun.write(path.join(directory, "url.txt"), page.url());
      return directory;
    },
    close: async () => {
      await context.close();
    },
    problems,
  };
};

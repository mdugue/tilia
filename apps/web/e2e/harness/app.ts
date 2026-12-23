// Opens the web app for one test: a fresh browser context (own storage,
// own OPFS), seeded with a demo family, on the page under test once
// `start()` has run.
import path from "node:path";

import { chromium } from "@playwright/test";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import type { ResearchMatch } from "@urahn/core";
import { STORAGE_KEYS } from "@urahn/ui/storage-keys";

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
  /**
   * Gives the app save and open dialogs of the system that answer at once
   * (`e2ePlatformOptions` in the app's e2e hook): a file is kept in the
   * page under its name, where `fileOnComputer` reads it and
   * `openOnComputer` opens it. For projects kept in a file.
   */
  saveDialog?: boolean;
  /**
   * The search for relatives of Urahn Atelier (ADR 019) answers with these
   * matches. Without them the app is Urahn, which has no such search.
   */
  research?: ResearchMatch[];
  /**
   * `page`: a browser that cannot paint on a canvas in a worker. The app
   * then draws a poster in the page itself, as SVG, where a test can read
   * its names and press them; by default a poster is pictures a worker
   * paints, which hold no text.
   */
  drawing?: "page";
}

export interface App {
  page: Page;
  /**
   * How long the app took to start: from the request for the page until
   * the project was open and its first page stood.
   */
  startMs: number;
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
  /**
   * Loads the app and waits until it has started. Apart from `openApp`, so
   * that a start that fails still leaves its page to take a picture of.
   */
  start: () => Promise<void>;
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
/**
 * Starting the app is not an action and has its own limit: the browser
 * loads the app, the fixture is imported and the project is read from the
 * database. On a runner of the CI that takes two to three seconds, with the
 * large family up to four and on a slow machine six (measured 2026-12-03).
 * While three large families started at once it was eight to nine, and
 * charged to the first `expect` of a test, the start alone used up its
 * seven seconds.
 */
export const START_TIMEOUT_MS = 30_000;
const STORAGE_DEFAULTS: Record<string, string> = {
  // No map tiles: tests make no request outside their own server.
  [STORAGE_KEYS.maps]: "off",
  [STORAGE_KEYS.welcome]: "seen",
};

/** Settings every page of the context starts with, unless it has its own. */
export const presetStorage = async (context: BrowserContext): Promise<void> => {
  await context.addInitScript((storage) => {
    for (const [key, value] of Object.entries(storage)) {
      if (localStorage.getItem(key) === null) {
        localStorage.setItem(key, value);
      }
    }
  }, STORAGE_DEFAULTS);
};

/** A route with no record on it, to leave a page for. */
const ELSEWHERE = { route: "/settings", title: t("settings:title") };

/** The address of the page without the project it names (`#/@<project>`). */
export const routeOf = (page: Page): string =>
  new URL(page.url()).hash.replace(/^#(?:\/@[^/]*)?/u, "");

const setRoute = async (page: Page, route: string): Promise<void> => {
  await page.evaluate((hash) => {
    location.hash = hash;
  }, route);
};

/**
 * Waits until the app has started: it renders nothing before the project is
 * open, and every page it then shows has a
 * title. An app that cannot start shows why instead, on a page of its own. Returns
 * how long the start took.
 */
export const started = async (
  page: Page,
  load: () => Promise<unknown>
): Promise<number> => {
  const begun = performance.now();
  await load();
  const title = page.getByRole("heading", { level: 1 });
  // The app's own page for a start that failed (`shell/problem-page.tsx`).
  // It has a title too, so it is asked for first.
  const failure = page.locator("[data-slot=problem-page]");
  await title
    .or(failure)
    // A dead link names what is missing twice; any title will do here.
    .first()
    .waitFor({ timeout: START_TIMEOUT_MS });
  if ((await failure.count()) > 0) {
    const reason = await failure.first().textContent();
    throw new Error(`The app did not start: ${(reason ?? "").trim()}`);
  }
  return performance.now() - begun;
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

export const openApp = async (options: AppOptions = {}): Promise<Session> => {
  const fixtureName = options.fixture ?? "lindner";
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
  await presetStorage(context);
  await context.addInitScript(
    (setup) => {
      // Without the save dialog of the system the app saves a file as a
      // download, which a test can wait for and read.
      Reflect.deleteProperty(globalThis, "showSaveFilePicker");
      Object.assign(globalThis, { urahnE2eMatches: setup.matches });
      // Page changes without the browser's view transitions: each one takes
      // pictures of the old and the new page, about half of what a page
      // change costs here. The app then swaps pages at once, as it does in
      // a browser without them.
      if (!setup.transitions) {
        Reflect.deleteProperty(Document.prototype, "startViewTransition");
      }
      if (setup.drawnInPage) {
        Reflect.deleteProperty(
          OffscreenCanvas.prototype,
          "transferToImageBitmap"
        );
      }
    },
    {
      drawnInPage: options.drawing === "page",
      matches: options.research ?? null,
      transitions: options.transitions === true,
    }
  );
  const page = await context.newPage();
  let problems: string[] = [];
  try {
    problems = await watchProblems(context, page, origin);
  } catch (error) {
    await context.close();
    throw error;
  }

  // Without a route the app begins on its overview, which a test may still ask for.
  let hasMoved = options.route !== undefined;
  const app: App = {
    demo: indexFixture(fixture.snapshot),
    goto: async (route) => {
      const isThere = routeOf(page) === route;
      if (isThere && !hasMoved) {
        return;
      }
      hasMoved = true;
      // Setting the address it already has changes nothing: the page
      // would stay as it is and pass for one that was opened anew.
      if (isThere) {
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
      await started(page, async () => await page.reload());
    },
    reopen: async () => {
      const route = routeOf(page);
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
    startMs: 0,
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
    start: async () => {
      const dialogs = options.saveDialog ? "&saveDialog" : "";
      const research = options.research ? "&research" : "";
      app.startMs = await started(
        page,
        async () =>
          await page.goto(
            `${origin}/?e2e=${fixtureName}${dialogs}${research}#${options.route ?? "/"}`,
            { timeout: START_TIMEOUT_MS }
          )
      );
    },
  };
};

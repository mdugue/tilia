// Records the app for a tutorial: the production build of the web app in
// the video's language, a fresh browser, and the steps of the tutorial
// (`scripts/steps/<id>.ts`). Writes `public/recordings/<id>.<lang>.mp4` and,
// next to the tutorial's code, `src/<id>/marks.<lang>.json`: when each step
// happens and where on the page, so the video can zoom there and draw the
// pointer. Buttons are found by their i18n key, so the same steps work in
// every language.
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { initI18n } from "@urahn/ui/i18n";

import type { Mark, Marks } from "../src/marks";
import type { Lang } from "../src/parts/lang";
import { demoProject } from "./demo";
import { hasBuild, PROJECT_NAME, serveApp } from "./serve-app";

const ROOT = path.join(import.meta.dir, "..");
const BROWSER_LOCALE = {
  de: "de-DE",
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  pt: "pt-BR",
} as const;

/** The page is laid out at 1280 × 720 and drawn twice as sharp, so the video can zoom in. */
export const VIEWPORT = { height: 720, width: 1280 };
const SCALE = 2;
const FPS = 30;
const JPEG_QUALITY = 92;
/** How long the pointer travels to its target; the video draws the way. */
const TRAVEL_MS = 700;
/** Pause between arriving and pressing, so the hover state shows. */
const REST_MS = 350;
/** Between two keys typed: a person typing briskly. */
const KEY_MS = 70;
const MS_PER_S = 1000;
/** Before the first frame: the page settles, the pointer waits off to the side. */
const SETTLE_MS = 600;
const POINTER_START = { x: VIEWPORT.width * 0.9, y: VIEWPORT.height * 0.95 };

/** The map in the tree's details column (`components/map/map-frame.tsx`). */
const MAP_FRAME = "aside div.isolate.overflow-hidden.rounded-2xl";
const TILES = "https://tiles.openfreemap.org/styles/positron";

/** What the steps of a tutorial work with. */
export interface Session {
  page: Page;
  lang: Lang;
  /** The app's text of a key in the video's language. Throws on a typo. */
  t: (key: string, values?: Record<string, string | number>) => string;
  /** Notes a moment of the recording, and where an element is on the page. */
  mark: (id: string, locator?: Locator) => Promise<void>;
  /** The pointer goes to the element (the video draws the way), rests, and clicks. */
  click: (id: string, locator: Locator) => Promise<void>;
  /** Out of the way at once, or whatever lies under the pointer opens its preview. */
  stepAside: (id: string, spot: { x: number; y: number }) => Promise<void>;
  /** Types into whatever has the focus, key by key. */
  type: (text: string) => Promise<void>;
  pause: (ms: number) => Promise<void>;
}

export interface Recording {
  /**
   * Whether the app starts with the demo family open, or empty on its
   * start page.
   */
  demo: boolean;
  /**
   * Files the app saves go where a browser without the system's save dialog
   * puts them, as a download, instead of opening a dialog no one sees.
   */
  downloads?: boolean;
  /** The address inside the app the recording starts on, e.g. `/tree`. */
  route?: string;
  /** What the recording waits for before its first frame. */
  ready: (session: Session) => Promise<void>;
  steps: (session: Session) => Promise<void>;
}

const tilesReachable = async (): Promise<boolean> => {
  try {
    const response = await fetch(TILES, { method: "HEAD" });
    return response.ok;
  } catch {
    return false;
  }
};

const box = async (locator: Locator): Promise<Mark["box"]> => {
  const found = await locator.boundingBox();
  if (!found) {
    throw new Error(`${locator.toString()} is not on the page.`);
  }
  return { h: found.height, w: found.width, x: found.x, y: found.y };
};

const pause = async (ms: number): Promise<void> => {
  await Bun.sleep(ms);
};

interface Frame {
  file: string;
  at: number;
}

/** Collects the frames Chromium paints, each with the time it was painted. */
const startFrames = async (page: Page, dir: string) => {
  const cdp = await page.context().newCDPSession(page);
  const frames: Frame[] = [];
  const writes: Promise<number>[] = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    const file = path.join(
      dir,
      `${String(frames.length).padStart(5, "0")}.jpg`
    );
    frames.push({
      at: (metadata.timestamp ?? Date.now() / MS_PER_S) * MS_PER_S,
      file,
    });
    writes.push(Bun.write(file, Buffer.from(data, "base64")));
    void cdp.send("Page.screencastFrameAck", { sessionId });
  });
  await cdp.send("Page.startScreencast", {
    format: "jpeg",
    quality: JPEG_QUALITY,
  });
  return {
    frames,
    stop: async (): Promise<void> => {
      await cdp.send("Page.stopScreencast");
      await Promise.all(writes);
    },
  };
};

/** Glues the frames into a video at a steady frame rate, each shown until the next one. */
const encode = async (
  frames: Frame[],
  end: number,
  dir: string,
  out: string
): Promise<void> => {
  const lines = frames.flatMap((frame, index) => {
    const next = frames[index + 1]?.at ?? end;
    return [
      `file '${frame.file}'`,
      `duration ${((next - frame.at) / MS_PER_S).toFixed(4)}`,
    ];
  });
  const last = frames.at(-1);
  if (last) {
    // The concat demuxer ignores the duration of the last entry.
    lines.push(`file '${last.file}'`);
  }
  const list = path.join(dir, "frames.txt");
  await Bun.write(list, lines.join("\n"));
  await mkdir(path.dirname(out), { recursive: true });
  const ffmpeg = Bun.spawn(
    [
      "ffmpeg",
      "-y",
      "-loglevel",
      "error",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      list,
      "-vf",
      `fps=${FPS}`,
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "12",
      "-pix_fmt",
      "yuv420p",
      out,
    ],
    { stderr: "inherit" }
  );
  if ((await ffmpeg.exited) !== 0) {
    throw new Error("ffmpeg could not encode the recording.");
  }
};

/** How a browser is opened on the app: as the recordings see it, or larger for a still. */
export interface AppOptions {
  lang: Lang;
  demo: boolean;
  downloads?: boolean;
  route?: string;
  viewport?: { width: number; height: number };
  scale?: number;
  colorScheme?: "light" | "dark";
}

/** What `openApp` hands back: the page, the app's texts, and a way to close it all. */
export interface OpenApp {
  page: Page;
  t: Session["t"];
  close: () => Promise<void>;
}

/**
 * The production build of the web app in a fresh browser, past its welcome
 * page, at the address `route`.
 */
export const openApp = async (options: AppOptions): Promise<OpenApp> => {
  if (!(await hasBuild())) {
    throw new Error(
      "apps/web/dist is missing. Run `bun run --filter @urahn/web build` first."
    );
  }
  const { lang, demo } = options;
  const scale = options.scale ?? SCALE;
  const i18n = await initI18n(lang);
  const t = (key: string, values?: Record<string, string | number>): string => {
    if (!i18n.exists(key, values)) {
      throw new Error(`Unknown i18n key "${key}".`);
    }
    return i18n.t(key, values ?? {});
  };
  const server = serveApp(demo ? await demoProject() : undefined);
  const browser = await chromium.launch({
    args: [`--force-device-scale-factor=${scale}`],
    executablePath: process.env.CHROMIUM_PATH,
  });
  const close = async (): Promise<void> => {
    await browser.close();
    await server.stop();
  };
  try {
    const context = await browser.newContext({
      colorScheme: options.colorScheme ?? "light",
      deviceScaleFactor: scale,
      locale: BROWSER_LOCALE[lang],
      viewport: options.viewport ?? VIEWPORT,
    });
    if (options.downloads) {
      await context.addInitScript(() => {
        Reflect.deleteProperty(globalThis, "showSaveFilePicker");
      });
    }
    const page = await context.newPage();
    const seed = demo ? `?e2e=${PROJECT_NAME}` : "";
    await page.goto(`http://127.0.0.1:${server.port}/${seed}`);

    // A first visit shows the welcome page; it is not part of a tutorial.
    await page
      .getByRole("checkbox", { name: t("welcome:again.label") })
      .uncheck();
    await page
      .getByRole("button", {
        name: t(demo ? "welcome:dismiss.project" : "welcome:dismiss.start"),
      })
      .click();
    if (options.route) {
      await page.evaluate((hash) => {
        location.hash = hash;
      }, options.route);
    }
    if (!(await tilesReachable())) {
      // Without the tile server the map says it could not load; in a video
      // that reads as a fault of the app, so the frame is left out.
      await page.addStyleTag({ content: `${MAP_FRAME} { display: none; }` });
    }
    return { close, page, t };
  } catch (error) {
    await close();
    throw error;
  }
};

export const record = async (
  id: string,
  lang: Lang,
  recording: Recording
): Promise<void> => {
  const videoFile = path.join(ROOT, `public/recordings/${id}.${lang}.mp4`);
  const marksFile = path.join(ROOT, `src/${id}/marks.${lang}.json`);
  const { close, page, t } = await openApp({
    demo: recording.demo,
    downloads: recording.downloads,
    lang,
    route: recording.route,
  });
  const dir = await mkdtemp(path.join(tmpdir(), "urahn-video-"));
  try {
    await page.mouse.move(POINTER_START.x, POINTER_START.y);

    let start = Date.now();
    const marks: Mark[] = [];
    const now = (): number => (Date.now() - start) / MS_PER_S;
    const session: Session = {
      click: async (mark, locator) => {
        const target = await box(locator);
        if (!target) {
          return;
        }
        marks.push({ box: target, id: `${mark}:move`, t: now() });
        await pause(TRAVEL_MS);
        await page.mouse.move(target.x + target.w / 2, target.y + target.h / 2);
        await pause(REST_MS);
        marks.push({ box: target, id: mark, t: now() });
        await page.mouse.down();
        await page.mouse.up();
      },
      lang,
      mark: async (mark, locator) => {
        marks.push({
          box: locator ? await box(locator) : undefined,
          id: mark,
          t: now(),
        });
      },
      page,
      pause,
      stepAside: async (mark, spot) => {
        marks.push({
          box: { ...spot, h: 0, w: 0 },
          id: `${mark}:move`,
          t: now(),
        });
        await page.mouse.move(spot.x, spot.y);
      },
      t,
      type: async (text) => {
        await page.keyboard.type(text, { delay: KEY_MS });
      },
    };
    await recording.ready(session);
    await pause(SETTLE_MS);

    const capture = await startFrames(page, dir);
    start = Date.now();
    await session.mark("start");
    await recording.steps(session);
    await session.mark("end");

    const end = Date.now();
    await capture.stop();
    const [first] = capture.frames;
    if (!first) {
      throw new Error("Chromium painted no frame.");
    }
    // Times count from the first frame of the video.
    const offset = (first.at - start) / MS_PER_S;
    const shifted = marks.map((entry) => ({
      ...entry,
      t: Number((entry.t - offset).toFixed(3)),
    }));
    await encode(capture.frames, end, dir, videoFile);
    const result: Marks = {
      duration: Number(((end - first.at) / MS_PER_S).toFixed(3)),
      marks: shifted,
      viewport: VIEWPORT,
    };
    await Bun.write(marksFile, `${JSON.stringify(result, null, 2)}\n`);
    process.stdout.write(
      `Recorded ${result.duration.toFixed(1)} s to ${path.relative(ROOT, videoFile)}\n`
    );
  } finally {
    await close();
    await rm(dir, { force: true, recursive: true });
  }
};

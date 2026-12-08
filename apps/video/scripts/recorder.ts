// Records the app for a tutorial: the production build of the web app in
// the video's language, a fresh browser, and the steps of the tutorial
// (`scripts/steps/<id>.ts`). Writes `public/recordings/<id>.<lang>.mp4` and,
// next to the tutorial's code, `src/<id>/marks.<lang>.json`: when each step
// happens and where on the page, so the video can zoom there and draw the
// pointer. Buttons are found by their i18n key, so the same steps work in
// every language.
import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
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
/**
 * The recording runs this many times slower than the video, and its frames
 * are put back at full speed: the page's clocks (`performance.now`, frame
 * times, CSS animations) and every pause. Chromium paints only about twenty
 * frames a second here, and the tree's glides last a quarter of a second, so
 * at full speed they show in four or five frames.
 */
const SLOW = 4;
/**
 * The app's motion (glides, fades) runs this many times slower in the video
 * than in the app: a glide of a quarter of a second is over before the eye
 * finds it in a video. Its page clocks therefore run `SLOW * MOTION` slower.
 */
const MOTION = 2;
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

/**
 * Runs the page's clocks `factor` times slower: `performance.now`, frame
 * times, and every CSS or script animation as it starts. Page changes
 * (`::view-transition`) keep their pace: CDP's `Animation.setPlaybackRate`,
 * which slows them too, left them standing half way until the next click.
 */
const slowClocks = (factor: number): void => {
  const realNow = performance.now.bind(performance);
  const from = realNow();
  const slowed = (time: number): number => from + (time - from) / factor;
  performance.now = () => slowed(realNow());
  const frame = globalThis.requestAnimationFrame.bind(globalThis);
  // oxlint-disable-next-line promise/prefer-await-to-callbacks -- requestAnimationFrame takes a callback
  globalThis.requestAnimationFrame = (callback) =>
    frame((time) => {
      // oxlint-disable-next-line promise/prefer-await-to-callbacks -- requestAnimationFrame takes a callback
      callback(slowed(time));
    });
  const seen = new WeakSet<Animation>();
  const slowAnimations = (): void => {
    for (const animation of document.getAnimations()) {
      if (seen.has(animation)) {
        continue;
      }
      seen.add(animation);
      const { effect } = animation;
      const pageChange =
        effect instanceof KeyframeEffect &&
        effect.pseudoElement?.startsWith("::view-transition");
      if (!pageChange) {
        animation.playbackRate /= factor;
      }
    }
    frame(slowAnimations);
  };
  frame(slowAnimations);
};

/** Scrolls whatever scrolls under `spot` by `px`, easing in and out over `ms`. */
const easedScroll = async ({
  ms,
  px,
  spot,
}: {
  ms: number;
  px: number;
  spot: { x: number; y: number };
}): Promise<void> => {
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- runs in the page, so it must sit inside
  const scrolls = (element: Element): boolean =>
    element.scrollHeight > element.clientHeight &&
    ["auto", "scroll"].includes(getComputedStyle(element).overflowY);
  let element = document.elementFromPoint(spot.x, spot.y);
  while (element && !scrolls(element)) {
    element = element.parentElement;
  }
  const target = element ?? document.scrollingElement;
  if (!target) {
    return;
  }
  const from = target.scrollTop;
  const begun = performance.now();
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- runs in the page, so it must sit inside
  const ease = (x: number): number =>
    x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  const { promise, resolve } = Promise.withResolvers<null>();
  const step = (): void => {
    const x = Math.min(1, (performance.now() - begun) / ms);
    target.scrollTop = from + px * ease(x);
    if (x < 1) {
      requestAnimationFrame(step);
    } else {
      resolve(null);
    }
  };
  requestAnimationFrame(step);
  await promise;
};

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
  /** Scrolls what lies under `spot` by `px` (up when negative), easing in and out. */
  scroll: (
    id: string,
    px: number,
    options: { ms: number; spot: { x: number; y: number } }
  ) => Promise<void>;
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

/** Waits `ms` of the video, which is longer in the slowed recording. */
const pause = async (ms: number): Promise<void> => {
  await Bun.sleep(ms * SLOW);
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

/**
 * Glues the frames into a video at a steady frame rate: each frame of the
 * video shows the last one Chromium painted by then. (The concat demuxer
 * would put the frames on a 25 fps grid, and every sixth frame of the video
 * would repeat.)
 */
const encode = async (
  frames: Frame[],
  end: number,
  dir: string,
  out: string
): Promise<void> => {
  const [first] = frames;
  if (!first) {
    return;
  }
  const steady = path.join(dir, "steady");
  await mkdir(steady, { recursive: true });
  const count = Math.ceil(((end - first.at) / MS_PER_S) * FPS);
  let shown = 0;
  const links: Promise<void>[] = [];
  for (let index = 0; index < count; index += 1) {
    const at = first.at + (index / FPS) * MS_PER_S;
    while ((frames[shown + 1]?.at ?? Number.POSITIVE_INFINITY) <= at) {
      shown += 1;
    }
    const name = `${String(index).padStart(6, "0")}.jpg`;
    links.push(
      symlink(frames[shown]?.file ?? first.file, path.join(steady, name))
    );
  }
  await Promise.all(links);
  await mkdir(path.dirname(out), { recursive: true });
  const ffmpeg = Bun.spawn(
    [
      "ffmpeg",
      "-y",
      "-loglevel",
      "error",
      "-framerate",
      String(FPS),
      "-i",
      path.join(steady, "%06d.jpg"),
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
  /** Runs the page's clocks this many times slower (recordings only). */
  slow?: number;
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
    if (options.slow) {
      await context.addInitScript(slowClocks, options.slow);
    }
    const page = await context.newPage();
    const seed = demo ? `?e2e=${PROJECT_NAME}` : "";
    await page.goto(`http://127.0.0.1:${server.port}/${seed}`);

    // A first visit opens the welcome; it is not part of a tutorial.
    await page
      .getByRole("dialog", { name: t("welcome:title") })
      .getByRole("button", { exact: true, name: t("common:actions.close") })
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
    slow: SLOW * MOTION,
  });
  const dir = await mkdtemp(path.join(tmpdir(), "urahn-video-"));
  try {
    await page.mouse.move(POINTER_START.x, POINTER_START.y);

    /** A moment of the browser in the time of the video, in ms. */
    const toVideo = (ms: number): number => ms / SLOW;
    let start = Date.now();
    const marks: Mark[] = [];
    const now = (): number => (toVideo(Date.now()) - toVideo(start)) / MS_PER_S;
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
      scroll: async (mark, px, { ms, spot }) => {
        marks.push({ id: mark, t: now() });
        // The page's clock runs MOTION times slower than the video's.
        await page.evaluate(easedScroll, { ms: ms / MOTION, px, spot });
      },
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
        await page.keyboard.type(text, { delay: KEY_MS * SLOW });
      },
    };
    await recording.ready(session);
    await pause(SETTLE_MS);

    const capture = await startFrames(page, dir);
    start = Date.now();
    await session.mark("start");
    await recording.steps(session);
    await session.mark("end");

    const end = toVideo(Date.now());
    await capture.stop();
    const frames = capture.frames.map((frame) => ({
      ...frame,
      at: toVideo(frame.at),
    }));
    const [first] = frames;
    if (!first) {
      throw new Error("Chromium painted no frame.");
    }
    // Times count from the first frame of the video.
    const offset = (first.at - toVideo(start)) / MS_PER_S;
    const shifted = marks.map((entry) => ({
      ...entry,
      t: Number((entry.t - offset).toFixed(3)),
    }));
    await encode(frames, end, dir, videoFile);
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

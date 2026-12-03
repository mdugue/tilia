// Records the app for the tutorial "GEDCOM-Datei öffnen": the production
// build of the web app, a fresh browser, the demo family as a GEDCOM file.
// Writes `public/recordings/gedcom-oeffnen.mp4` and, next to the video's
// code, `src/gedcom-oeffnen/marks.json`: when each step happens and where on
// the page, so the video can zoom there and draw the pointer.
//
//   bun run --filter @urahn/web build
//   bun run --filter @urahn/video record
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import type { Mark, Marks } from "../src/marks";
import { demoGedcom } from "./demo-gedcom";
import { hasBuild, serveApp } from "./serve-app";

const ROOT = path.join(import.meta.dir, "..");
const VIDEO_FILE = path.join(ROOT, "public/recordings/gedcom-oeffnen.mp4");
const MARKS_FILE = path.join(ROOT, "src/gedcom-oeffnen/marks.json");
const FILE_NAME = "Familie Lindner.ged";

/** The page is laid out at 1280 × 720 and drawn twice as sharp, so the video can zoom in. */
const VIEWPORT = { height: 720, width: 1280 };
const SCALE = 2;
const FPS = 30;
const JPEG_QUALITY = 92;
/** How long the pointer travels to its target; the video draws the way. */
const TRAVEL_MS = 700;
/** Pause between arriving and pressing, so the hover state shows. */
const REST_MS = 350;
const MS_PER_S = 1000;
/** Where the pointer waits without touching anything: beside the project title, on the empty canvas. */
const QUIET_ON_OVERVIEW = { x: 1000, y: 110 };
const QUIET_ON_TREE = { x: 760, y: 640 };

/** The map in the tree's details column (`components/map/map-frame.tsx`). */
const MAP_FRAME = "aside div.isolate.overflow-hidden.rounded-2xl";
const TILES = "https://tiles.openfreemap.org/styles/positron";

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
  dir: string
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
  await mkdir(path.dirname(VIDEO_FILE), { recursive: true });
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
      VIDEO_FILE,
    ],
    { stderr: "inherit" }
  );
  if ((await ffmpeg.exited) !== 0) {
    throw new Error("ffmpeg could not encode the recording.");
  }
};

const record = async (): Promise<void> => {
  if (!(await hasBuild())) {
    throw new Error(
      "apps/web/dist is missing. Run `bun run --filter @urahn/web build` first."
    );
  }
  const gedcom = Buffer.from(await demoGedcom()).toString("base64");
  const server = serveApp();
  const browser = await chromium.launch({
    args: [`--force-device-scale-factor=${SCALE}`],
    executablePath: process.env.CHROMIUM_PATH,
  });
  const dir = await mkdtemp(path.join(tmpdir(), "urahn-video-"));
  try {
    const context = await browser.newContext({
      colorScheme: "light",
      deviceScaleFactor: SCALE,
      locale: "de-DE",
      viewport: VIEWPORT,
    });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${server.port}/`);

    // A first visit shows the welcome page; the tutorial starts on the start page.
    await page
      .getByRole("checkbox", { name: "Beim nächsten Start wieder zeigen" })
      .uncheck();
    await page.getByRole("button", { name: "Zur Startseite" }).click();
    await page.getByRole("heading", { name: "Neu beginnen" }).waitFor();
    if (!(await tilesReachable())) {
      // Without the tile server the map says it could not load; in a video
      // that reads as a fault of the app, so the frame is left out.
      await page.addStyleTag({ content: `${MAP_FRAME} { display: none; }` });
    }
    await page.mouse.move(VIEWPORT.width * 0.9, VIEWPORT.height * 0.95);
    await pause(600);

    const capture = await startFrames(page, dir);
    const start = Date.now();
    const marks: Mark[] = [];
    const now = (): number => (Date.now() - start) / MS_PER_S;
    const mark = async (id: string, locator?: Locator): Promise<void> => {
      marks.push({
        box: locator ? await box(locator) : undefined,
        id,
        t: now(),
      });
    };
    /** The pointer goes to the element (the video draws the way), rests, and clicks. */
    const click = async (id: string, locator: Locator): Promise<void> => {
      const target = await box(locator);
      if (!target) {
        return;
      }
      marks.push({ box: target, id: `${id}:move`, t: now() });
      await pause(TRAVEL_MS);
      await page.mouse.move(target.x + target.w / 2, target.y + target.h / 2);
      await pause(REST_MS);
      marks.push({ box: target, id, t: now() });
      await page.mouse.down();
      await page.mouse.up();
    };

    /** Out of the way at once, or whatever lies under the pointer opens its preview. */
    const stepAside = async (
      id: string,
      spot: { x: number; y: number }
    ): Promise<void> => {
      marks.push({ box: { ...spot, h: 0, w: 0 }, id: `${id}:move`, t: now() });
      await page.mouse.move(spot.x, spot.y);
    };

    await mark("start");
    await pause(2200);

    // The file is dragged onto the page; the video draws the file card.
    const importRow = page
      .getByRole("listitem")
      .filter({ hasText: "Datei importieren" });
    await mark("drag", importRow);
    await pause(1100);
    const drag = async (type: "dragover" | "drop"): Promise<void> => {
      await page.evaluate(
        ({ base64, name, kind }) => {
          const bytes = Uint8Array.from(
            atob(base64),
            (char) => char.codePointAt(0) ?? 0
          );
          const transfer = new DataTransfer();
          transfer.items.add(new File([bytes], name, { type: "text/plain" }));
          document.querySelector("[data-slot=start-screen]")?.dispatchEvent(
            new DragEvent(kind, {
              bubbles: true,
              cancelable: true,
              dataTransfer: transfer,
            })
          );
        },
        { base64: gedcom, kind: type, name: FILE_NAME }
      );
    };
    await drag("dragover");
    await mark("over", importRow);
    await pause(900);
    await drag("drop");
    await mark("drop", importRow);

    const summary = page.getByRole("dialog");
    await summary.getByRole("button", { name: "Schließen" }).waitFor();
    await pause(400);
    await mark("summary", summary);
    await pause(4200);
    await click("close", summary.getByRole("button", { name: "Schließen" }));
    await stepAside("aside", QUIET_ON_OVERVIEW);

    const toTree = page.getByRole("button", { name: "Im Stammbaum zeigen" });
    await toTree.waitFor();
    await pause(300);
    await mark("overview", page.getByRole("main"));
    await pause(2600);
    await click("to-tree", toTree);
    await stepAside("aside-tree", QUIET_ON_TREE);

    const tree = page.getByRole("group", { name: /^Stammbaum von /u });
    await tree.waitFor();
    await mark("tree", tree);
    await pause(2600);

    // One branch opens further: the parents of a grandmother.
    await click(
      "branch",
      tree.getByRole("button", { name: /^Eltern von Elsa Marie Lindner/u })
    );
    await pause(300);
    await mark("opened", tree);
    await pause(3600);
    await mark("end");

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
    await encode(capture.frames, end, dir);
    const result: Marks = {
      duration: Number(((end - first.at) / MS_PER_S).toFixed(3)),
      marks: shifted,
      viewport: VIEWPORT,
    };
    await Bun.write(MARKS_FILE, `${JSON.stringify(result, null, 2)}\n`);
    process.stdout.write(
      `Recorded ${result.duration.toFixed(1)} s to ${path.relative(ROOT, VIDEO_FILE)}\n`
    );
  } finally {
    await browser.close();
    await server.stop();
    await rm(dir, { force: true, recursive: true });
  }
};

await record();

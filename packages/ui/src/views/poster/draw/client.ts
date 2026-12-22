import { nameFontOf, POSTER_FONTS } from "../art";
import type { PosterFont } from "../art";
import { fontFilesFor } from "../fonts";
import type { FontFile } from "../fonts";
import type { View } from "./paint";
import type { DrawReply, DrawRequest, SheetData } from "./protocol";
import type { PickArea } from "./scene";

/*
 * The page's side of the worker that draws a poster or card: it hands over
 * a sheet, and asks for pictures of parts of it. A worker of its own, not
 * the one that lays out: that one is stopped whenever a newer layout is
 * asked for, and the poster on the page must stay drawable meanwhile.
 */

/** Whether this browser can draw a poster off the page at all. */
export const canDrawApart = (): boolean =>
  typeof Worker !== "undefined" &&
  typeof OffscreenCanvas !== "undefined" &&
  "transferToImageBitmap" in OffscreenCanvas.prototype &&
  typeof ImageBitmapRenderingContext !== "undefined";

export interface Drawer {
  /** Hands a sheet over; settles once it can be painted, with its number. */
  take: (
    sheet: SheetData
  ) => Promise<{ sheet: number; picks: readonly PickArea[] }>;
  /** A picture of part of a sheet; `null` when the worker holds another. */
  paint: (
    sheet: number,
    view: View,
    size: { width: number; height: number }
  ) => Promise<ImageBitmap | null>;
  /** The sheet's drawing as SVG text (`svgText`), for a file. */
  svg: (sheet: number) => Promise<string | null>;
  /** Ends the worker. */
  close: () => void;
}

interface Waiting {
  resolve: (reply: DrawReply) => void;
  reject: (error: Error) => void;
}

/** Read once for each face: the page's style sheets are long. */
const files = new Map<PosterFont, readonly FontFile[]>();
const filesFor = (font: PosterFont): readonly FontFile[] => {
  let known = files.get(font);
  if (!known) {
    known = fontFilesFor(`${POSTER_FONTS[font]},${nameFontOf(font)}`);
    files.set(font, known);
  }
  return known;
};

/** A picture read on the page, for the ones a worker cannot read. */
const pictureOf = async (href: string): Promise<ImageBitmap | null> => {
  try {
    const image = new Image();
    image.src = href;
    await image.decode();
    return await createImageBitmap(image);
  } catch {
    // A picture that cannot be read leaves its place empty.
    return null;
  }
};

export const createDrawer = (): Drawer => {
  const worker = new Worker(new URL("draw.worker.ts", import.meta.url), {
    type: "module",
  });
  const waiting = new Map<number, Waiting>();
  let nextId = 1;
  const failAll = (error: Error): void => {
    for (const { reject } of waiting.values()) {
      reject(error);
    }
    waiting.clear();
  };
  worker.addEventListener("message", ({ data }: MessageEvent<DrawReply>) => {
    const asked = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.kind === "failed") {
      asked?.reject(new Error(data.message));
    } else {
      asked?.resolve(data);
    }
  });
  worker.addEventListener("error", (event) => {
    failAll(new Error(event.message || "The worker that draws failed"));
  });
  const ask = async (
    request: (id: number) => DrawRequest,
    handed: Transferable[] = []
  ): Promise<DrawReply> => {
    const id = nextId;
    nextId += 1;
    // oxlint-disable-next-line promise/avoid-new -- bridges the worker's message protocol to a promise
    const done = new Promise<DrawReply>((resolve, reject) => {
      waiting.set(id, { reject, resolve });
    });
    worker.postMessage(request(id), handed);
    return await done;
  };
  return {
    close: () => {
      worker.terminate();
      failAll(new Error("The worker that draws was closed"));
    },
    paint: async (sheet, view, { width, height }) => {
      const got = await ask((id) => ({
        height,
        id,
        kind: "paint",
        sheet,
        view,
        width,
      }));
      return got.kind === "paint" ? got.picture : null;
    },
    svg: async (sheet) => {
      const got = await ask((id) => ({ id, kind: "svg", sheet }));
      return got.kind === "svg" ? got.svg : null;
    },
    take: async (sheet) => {
      const fonts = filesFor(sheet.style.font);
      const got = await ask((id) => ({ fonts, id, kind: "sheet", sheet }));
      if (got.kind !== "sheet") {
        return { picks: [], sheet: got.id };
      }
      if (got.unread.length > 0) {
        const read = await Promise.all(
          got.unread.map(async (href) => ({
            href,
            picture: await pictureOf(href),
          }))
        );
        const pictures = read.flatMap(({ href, picture }) =>
          picture ? [{ href, picture }] : []
        );
        await ask(
          (id) => ({ id, kind: "pictures", pictures }),
          pictures.map(({ picture }) => picture)
        );
      }
      return { picks: got.picks, sheet: got.id };
    },
  };
};

/**
 * How many workers paint side by side: a large poster in view is painted
 * in strips, one for each, on half the cores a computer has: the other
 * half lay out, and keep the page going.
 */
const MOST_PAINTERS = 4;

const paintersFor = (): number =>
  Math.max(
    1,
    Math.min(
      MOST_PAINTERS,
      Math.floor((globalThis.navigator?.hardwareConcurrency ?? 2) / 2)
    )
  );

/**
 * The helpers take a sheet this long after its first picture, when no
 * newer one came: a row of changes is not slowed down by them.
 */
const HELPERS_WAIT_MS = 400;

/** A picture this small is painted by one worker; strips would not pay. */
const FEWEST_PIXELS_TO_SHARE = 250_000;

/** The strips of `rows` rows, one for each of `count` painters. */
const stripsOf = (
  rows: number,
  count: number
): { top: number; height: number }[] => {
  const each = Math.ceil(rows / count);
  const strips: { top: number; height: number }[] = [];
  for (let top = 0; top < rows; top += each) {
    strips.push({ height: Math.min(each, rows - top), top });
  }
  return strips;
};

/**
 * Several drawers that paint a strip each of a picture, put together on
 * the page into one. The first takes a sheet at once and paints alone
 * until the others hold it too: they take it after it, so a change is
 * not slowed down by them, and a zoom or move after it is painted by all.
 */
const createDrawerPool = (count: number): Drawer => {
  const lead = createDrawer();
  const helpers = Array.from({ length: count - 1 }, () => createDrawer());
  /** The pool's sheet, the lead's number for it, and each helper's once it holds it. */
  let held: { sheet: number; lead: number; helpers: (number | null)[] } | null =
    null;
  /** Hands the held sheet to the helpers, once, after its first picture. */
  let handOver: (() => void) | null = null;
  let asked = 0;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  return {
    close: () => {
      clearTimeout(waiting);
      lead.close();
      for (const helper of helpers) {
        helper.close();
      }
    },
    paint: async (sheet, view, size) => {
      if (held?.sheet !== sheet) {
        return null;
      }
      const own = { drawer: lead, id: held.lead };
      const ready = [own];
      for (const [index, id] of held.helpers.entries()) {
        const drawer = helpers[index];
        if (drawer && id !== null) {
          ready.push({ drawer, id });
        }
      }
      if (
        ready.length === 1 ||
        size.width * size.height < FEWEST_PIXELS_TO_SHARE
      ) {
        const picture = await lead.paint(held.lead, view, size);
        if (handOver) {
          clearTimeout(waiting);
          waiting = setTimeout(handOver, HELPERS_WAIT_MS);
          handOver = null;
        }
        return picture;
      }
      const strips = stripsOf(size.height, ready.length);
      const pictures = await Promise.all(
        strips.map(async ({ top, height }, index) => {
          const { drawer, id } = ready[index] ?? own;
          return await drawer.paint(
            id,
            { ...view, top: view.top + top / view.scale },
            { height, width: size.width }
          );
        })
      );
      const whole = new OffscreenCanvas(size.width, size.height);
      const context = whole.getContext("2d");
      let complete = context !== null;
      for (const [index, picture] of pictures.entries()) {
        if (picture && context) {
          context.drawImage(picture, 0, strips[index]?.top ?? 0);
        } else {
          complete = false;
        }
        picture?.close();
      }
      // A strip a worker did not paint (it holds a newer sheet) leaves the
      // picture unfinished: there is none.
      return complete ? whole.transferToImageBitmap() : null;
    },
    svg: async (sheet) =>
      held?.sheet === sheet ? await lead.svg(held.lead) : null,
    take: async (sheet) => {
      asked += 1;
      const mine = asked;
      // A sheet before it is not handed to the helpers any more.
      clearTimeout(waiting);
      handOver = null;
      const first = await lead.take(sheet);
      if (mine !== asked) {
        return { picks: [], sheet: mine };
      }
      const theirs: (number | null)[] = helpers.map(() => null);
      held = { helpers: theirs, lead: first.sheet, sheet: mine };
      // After the first picture: until then they would take the cores it
      // is painted on.
      handOver = () => {
        for (const [index, helper] of helpers.entries()) {
          void (async () => {
            try {
              const taken = await helper.take(sheet);
              theirs[index] = taken.sheet;
            } catch {
              // Without this helper the others paint its strips.
            }
          })();
        }
      };
      return { picks: first.picks, sheet: mine };
    },
  };
};

let shared: Drawer | null = null;

/** The workers that draw, started when first asked for. */
export const sharedDrawer = (): Drawer => {
  const count = paintersFor();
  shared ??= count > 1 ? createDrawerPool(count) : createDrawer();
  return shared;
};

/** Lets go of the workers and the sheet they hold (the poster was left). */
export const releaseDrawer = (): void => {
  shared?.close();
  shared = null;
};

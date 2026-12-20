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
  /** The sheet as SVG text, for a file. */
  markup: (sheet: number) => Promise<string | null>;
  /** Ends the worker. */
  close: () => void;
}

interface Waiting {
  resolve: (reply: DrawReply) => void;
  reject: (error: Error) => void;
}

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
    markup: async (sheet) => {
      const got = await ask((id) => ({ id, kind: "markup", sheet }));
      return got.kind === "markup" ? got.markup : null;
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
    take: async (sheet) => {
      const got = await ask((id) => ({ id, kind: "sheet", sheet }));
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

let shared: Drawer | null = null;

/** The one worker that draws, started when first asked for. */
export const sharedDrawer = (): Drawer => {
  shared ??= createDrawer();
  return shared;
};

/** Lets go of the worker and the sheet it holds (the poster was left). */
export const releaseDrawer = (): void => {
  shared?.close();
  shared = null;
};

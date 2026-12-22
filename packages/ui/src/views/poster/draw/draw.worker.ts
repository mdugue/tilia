import { OLD_FIGURES, oldFiguresName } from "../fonts";
import type { FontFile } from "../fonts";
import type { Mark } from "./marks";
import { rulerOn } from "./measure";
import { paintScene } from "./paint";
import type { DrawReply, DrawRequest, SheetData } from "./protocol";
import { sceneOf } from "./scene";
import type { Scene } from "./scene";
import { artOf } from "./sheet";
import { svgText } from "./svg";

/*
 * Draws a poster or card off the page: it makes the drawing's marks, turns
 * them into a list to paint, and paints the part asked for on a canvas of
 * its own. The page gets pictures; the thousands of shapes never stand in
 * its document.
 */

/** The part of the dedicated worker scope this file uses. */
interface DrawWorkerScope {
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<DrawRequest>) => void
  ) => void;
  postMessage: (message: DrawReply, transfer?: Transferable[]) => void;
  fonts: { add: (face: FontFace) => void };
}

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the DOM lib types `self` as Window; in a worker it is the worker scope
const scope = globalThis as unknown as DrawWorkerScope;

const reply = (message: DrawReply, transfer: Transferable[] = []): void => {
  scope.postMessage(message, transfer);
};

const ruler = rulerOn(new OffscreenCanvas(1, 1).getContext("2d"));

/** Font files asked for once, loaded or not. */
const fontsAsked = new Map<string, Promise<void>>();

const loadFont = async (file: FontFile): Promise<void> => {
  try {
    const source = `url(${JSON.stringify(file.url)})`;
    const as = {
      stretch: file.stretch || "normal",
      style: file.style || "normal",
      unicodeRange: file.unicodeRange || "U+0-10FFFF",
      weight: file.weight || "normal",
    };
    const plain = new FontFace(file.family, source, as);
    scope.fonts.add(await plain.load());
    const figures = new FontFace(oldFiguresName(file.family), source, {
      ...as,
      featureSettings: OLD_FIGURES,
    });
    scope.fonts.add(await figures.load());
  } catch {
    // Without the file the text stands in the next face of its family.
  }
};

const fontsReady = async (files: readonly FontFile[]): Promise<void> => {
  await Promise.all(
    files.map(async (file) => {
      let asked = fontsAsked.get(file.url);
      if (!asked) {
        asked = loadFont(file);
        fontsAsked.set(file.url, asked);
      }
      await asked;
    })
  );
  // A face loaded since the last text was measured changes its widths.
  ruler.forget();
};

const pictures = new Map<string, ImageBitmap>();

/** Reads the pictures of a drawing; answers with those it could not read. */
const picturesReady = async (
  hrefs: readonly string[]
): Promise<readonly string[]> => {
  const unread: string[] = [];
  await Promise.all(
    hrefs
      .filter((href) => !pictures.has(href))
      .map(async (href) => {
        try {
          const response = await fetch(href);
          pictures.set(href, await createImageBitmap(await response.blob()));
        } catch {
          // A worker reads photos, not drawings: the page is asked for those.
          unread.push(href);
        }
      })
  );
  return unread;
};

/** The sheet the worker holds: one at a time, the last one asked for. */
let held: { id: number; art: Mark; scene: Scene } | null = null;
let surface: OffscreenCanvas | null = null;

/** The sheet asked for last: one that a newer one follows is not drawn. */
let newest = 0;

/** Lets go of the pictures the sheet held no longer shows. */
const forget = (hrefs: readonly string[]): void => {
  const kept = new Set(hrefs);
  for (const [href, picture] of pictures) {
    if (!kept.has(href)) {
      picture.close();
      pictures.delete(href);
    }
  }
};

const take = async (
  id: number,
  sheet: SheetData,
  fonts: readonly FontFile[]
): Promise<void> => {
  if (id !== newest) {
    // Overtaken while it waited: the page shows the newer sheet anyway.
    reply({ id, kind: "sheet", picks: [], unread: [] });
    return;
  }
  await fontsReady(fonts);
  const art = artOf(sheet);
  const scene = sceneOf(art, ruler.measure);
  const unread = await picturesReady(scene.hrefs);
  held = { art, id, scene };
  forget(scene.hrefs);
  reply({ id, kind: "sheet", picks: scene.picks, unread });
};

const paint = (
  id: number,
  { sheet, view, width, height }: Extract<DrawRequest, { kind: "paint" }>
): void => {
  // A sheet the page has asked to replace is not painted any more: the
  // newer one would wait behind it.
  if (held?.id !== sheet || sheet !== newest) {
    reply({ id, kind: "paint", picture: null });
    return;
  }
  surface ??= new OffscreenCanvas(width, height);
  // Setting the size also empties the canvas.
  surface.width = width;
  surface.height = height;
  const context = surface.getContext("2d");
  if (!context) {
    throw new Error("No canvas to draw the poster on.");
  }
  paintScene(context, held.scene, view, { height, width }, pictures);
  const picture = surface.transferToImageBitmap();
  reply({ id, kind: "paint", picture }, [picture]);
};

/** One after the other: a sheet is taken before the paint that follows it. */
let queue: Promise<void> = Promise.resolve();

const answer = async (request: DrawRequest): Promise<void> => {
  try {
    if (request.kind === "sheet") {
      await take(request.id, request.sheet, request.fonts);
    } else if (request.kind === "paint") {
      paint(request.id, request);
    } else if (request.kind === "pictures") {
      for (const { href, picture } of request.pictures) {
        pictures.set(href, picture);
      }
      reply({ id: request.id, kind: "pictures" });
    } else {
      reply({
        id: request.id,
        kind: "svg",
        svg: held?.id === request.sheet ? svgText(held.art) : null,
      });
    }
  } catch (error) {
    reply({
      id: request.id,
      kind: "failed",
      message: error instanceof Error ? error.message : String(error),
    });
  }
};

scope.addEventListener("message", ({ data }) => {
  if (data.kind === "sheet") {
    newest = data.id;
  }
  queue = (async () => {
    await queue;
    await answer(data);
  })();
});

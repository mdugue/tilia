import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { PosterArt } from "../art";
import { artWordsFrom } from "../art-words";
import { CardFront } from "../card";
import { FoldBackArt } from "../fold-back";
import { OLD_FIGURES, oldFiguresName } from "../fonts";
import type { FontFile } from "../fonts";
import { measureWith } from "../metrics";
import { parseMarkup } from "./markup";
import { lettersOf, paintScene, setFont } from "./paint";
import type { DrawReply, DrawRequest, SheetData } from "./protocol";
import { sceneOf } from "./scene";
import type { MeasureText, Scene } from "./scene";

/*
 * Draws a poster or card off the page: it makes the drawing's SVG as the
 * page would, reads it into a list to paint, and paints the part asked
 * for on a canvas of its own. The page gets pictures; the thousands of
 * shapes never stand in its document.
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

/** Text is measured large and brought down: small sizes round. */
const MEASURED_AT = 100;
const ruler = new OffscreenCanvas(1, 1).getContext("2d");
let ruled = "";
/** Widths at `MEASURED_AT`: a family's names and years come again and again. */
const widths = new Map<string, number>();

const measure: MeasureText = (face, text) => {
  if (!ruler) {
    return text.length * face.size * 0.5;
  }
  const key = `${face.font.replace(`${face.size}px`, `${MEASURED_AT}px`)}|${face.caps}`;
  if (key !== ruled) {
    setFont(ruler, face, MEASURED_AT);
    ruled = key;
  }
  const known = `${key}|${text}`;
  let width = widths.get(known);
  if (width === undefined) {
    ({ width } = ruler.measureText(lettersOf(ruler, face, text)));
    widths.set(known, width);
  }
  return (width * face.size) / MEASURED_AT + face.spacing * text.length;
};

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
  ruled = "";
  widths.clear();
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

const SVG = "http://www.w3.org/2000/svg";

const markupOf = ({
  layout,
  style: data,
  width,
  height,
  scale,
  bleed,
  card,
  back,
}: SheetData): string => {
  const style = {
    ...data,
    measure: measureWith(data.metrics),
    titleMeasure: measureWith(data.titleMetrics),
    words: artWordsFrom(data.words),
  };
  const art = () => {
    if (card) {
      return createElement(CardFront, { ...card, layout, style });
    }
    return back
      ? createElement(FoldBackArt, { ...back, bleed, height, style, width })
      : createElement(PosterArt, {
          bleed,
          height,
          layout,
          scale,
          style,
          width,
        });
  };
  return renderToStaticMarkup(
    createElement(
      "svg",
      { viewBox: `0 0 ${width} ${height}`, xmlns: SVG },
      art()
    )
  );
};

/** The sheet the worker holds: one at a time, the last one asked for. */
let held: { id: number; markup: string; scene: Scene } | null = null;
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

const take = async (id: number, sheet: SheetData): Promise<void> => {
  if (id !== newest) {
    // Overtaken while it waited: the page shows the newer sheet anyway.
    reply({ id, kind: "sheet", picks: [], unread: [] });
    return;
  }
  await fontsReady(sheet.fonts);
  const markup = markupOf(sheet);
  const scene = sceneOf(parseMarkup(markup), measure);
  const unread = await picturesReady(scene.hrefs);
  held = { id, markup, scene };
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
      await take(request.id, request.sheet);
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
        kind: "markup",
        markup: held?.id === request.sheet ? held.markup : null,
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

import { PosterArt } from "../art";
import { artWordsFrom } from "../art-words";
import { CardFront, CardSheetArt } from "../card-art";
import { FoldBackArt } from "../fold-back";
import { measureWith } from "../metrics";
import type { Mark } from "./marks";
import type { SheetData } from "./protocol";

const drawnOn = ({
  content,
  style: data,
  width,
  height,
  bleed,
}: SheetData): Mark | null => {
  const style = {
    ...data,
    measure: measureWith(data.metrics),
    titleMeasure: measureWith(data.titleMetrics),
    words: artWordsFrom(data.words),
  };
  if (content.kind === "back") {
    return FoldBackArt({ ...content, bleed, height, style, width });
  }
  if (content.kind === "poster") {
    return PosterArt({ ...content, bleed, height, style, width });
  }
  const { printed, ...card } = content;
  return printed
    ? CardSheetArt({ ...card, ...printed, style })
    : CardFront({ ...card, style });
};

/**
 * The drawing of a sheet. Everything a sheet becomes is made from it: what
 * the worker paints on screen and for a picture or a PDF, the SVG file, and
 * what the browser prints.
 */
export const artOf = (sheet: SheetData): Mark => {
  const drawn = drawnOn(sheet);
  return { children: drawn ? [drawn] : [], props: {}, tag: "g" };
};

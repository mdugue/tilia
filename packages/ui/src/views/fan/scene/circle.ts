import type { CircleSize } from "../../person/circle";
import { estimateTextWidth } from "../layout/text";

/** At most this many dots, as on a card of the tree; a number says the rest. */
const MAX_DOTS = 5;

/** Share of the line's font size a dot is drawn at, as the sex dot. */
export const CIRCLE_GLYPH_SIZE = 0.7;

export interface CircleGlyphs {
  /** "●" for each person who is known. */
  known: string;
  /** "○" for each name no person stands for yet. */
  names: string;
  /** The whole count, when the dots do not show everyone. */
  count: string | null;
}

/**
 * A person's circle as glyphs after the dates of a chart slot, as
 * `CircleDots` shows it under a card of the tree: known persons first,
 * then names, at most five, and the number of all when there are more.
 */
export const circleGlyphs = (size: CircleSize): CircleGlyphs => {
  const total = size.known + size.names;
  const shown = Math.min(total, MAX_DOTS);
  const known = Math.min(size.known, shown);
  return {
    count: total > shown ? String(total) : null,
    known: "●".repeat(known),
    names: "○".repeat(shown - known),
  };
};

/** How much of a line the glyphs of a circle take, with the space before. */
export const circleGlyphWidth = (
  size: CircleSize,
  fontSize: number
): number => {
  const { known, names, count } = circleGlyphs(size);
  const small = fontSize * CIRCLE_GLYPH_SIZE;
  return (
    estimateTextWidth(" ", fontSize) +
    estimateTextWidth(`${known}${names}${count ? ` ${count}` : ""}`, small)
  );
};

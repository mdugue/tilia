import { titleAlignOf } from "./art";
import type { PosterLayout } from "./layout";
import { readabilityOf, readableShare, smallestPoints } from "./paper";
import type { PaperFit, SheetSide } from "./paper";

/*
 * A card: an A4 sheet folded once, so its front is half the sheet (A5).
 * The front holds a greeting, a line under it and the drawing; the back
 * holds only the credit; the inside stays empty for what is written by hand.
 */

/** A card: its greeting, and how its sheet is printed. */
export interface CardSetup {
  greeting: string;
  folded: boolean;
  foldMarks: boolean;
}

/** Half an A4 sheet: short side, long side. */
const HALF_A4: readonly [number, number] = [148.5, 210];
const A4: readonly [number, number] = [210, 297];
export const CARD_MARGIN = 11;
/** Room above the drawing for the greeting and the line under it. */
const GREETING_BAND = 34;
/** A greeting flush to one side stands in two lines and needs more room. */
const FLUSH_BAND = 46;

export const greetingBand = (layout: PosterLayout): number =>
  titleAlignOf(layout) === "middle" ? GREETING_BAND : FLUSH_BAND;
/** A card is seen from close by: the drawing need not grow past this. */
const MOST_SCALE = 1;

const scaleOn = (layout: PosterLayout, width: number, height: number) =>
  Math.min(
    MOST_SCALE,
    (width - 2 * CARD_MARGIN) / layout.width,
    (height - 2 * CARD_MARGIN - greetingBand(layout)) / layout.height
  );

/**
 * The front of the card, upright or across as asked, else whichever lets
 * the drawing be larger; the readability says how many names can still be read on it.
 */
export const cardFit = (
  layout: PosterLayout,
  side: SheetSide = "auto"
): PaperFit => {
  const [short, long] = HALF_A4;
  const upright = scaleOn(layout, short, long);
  const across = scaleOn(layout, long, short);
  // Where both reach full size, the shape of the drawing decides.
  const wide = layout.width > layout.height + greetingBand(layout);
  const landscape =
    side === "auto"
      ? across > upright || (across === upright && wide)
      : side === "across";
  const scale = landscape ? across : upright;
  const share = readableShare(layout.nameSizes, scale);
  return {
    height: landscape ? short : long,
    landscape,
    paper: { home: true, id: "card", size: HALF_A4 },
    readability: readabilityOf(share, false),
    scale,
    share,
    smallest: smallestPoints(layout.nameSizes, scale),
    width: landscape ? long : short,
  };
};

/**
 * The sheet a card is printed on: folded, an A4 sheet (upright for a card
 * that is across); otherwise the front alone, in A5.
 */
export const cardSheet = (
  fit: PaperFit,
  folded: boolean
): { width: number; height: number } => {
  if (!folded) {
    return { height: fit.height, width: fit.width };
  }
  return fit.landscape
    ? { height: A4[1], width: A4[0] }
    : { height: A4[0], width: A4[1] };
};

/** Where the front lies on the printed sheet. */
export const cardFrontAt = (fit: PaperFit): readonly [number, number] =>
  fit.landscape ? [0, fit.height] : [fit.width, 0];

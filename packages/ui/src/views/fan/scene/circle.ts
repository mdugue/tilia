import type { CircleSize } from "../../person/circle";
import { estimateTextWidth } from "../layout/text";

/** At most this many dots, as on a card of the tree; a number says the rest. */
const MAX_DOTS = 5;
/** Distance between the centres of two dots. */
export const CIRCLE_STEP = 7;
export const CIRCLE_DOT_RADIUS = 2.5;
export const CIRCLE_FONT = 8;
/** The tab the dots sit on: as high as a dot with a little room around. */
export const CIRCLE_TAB_HEIGHT = 12;
/** Room between the tab's rounded ends and the first and last dot. */
const TAB_PAD = 3.5;
/** Even with one dot the tab is a small bar, not a ring around a dot. */
const TAB_MIN_WIDTH = 20;
export const CIRCLE_COUNT_GAP = 2;

/** What the tab shows: a dot per person, filled for who is known. */
export interface CircleRow {
  dots: ("known" | "name")[];
  /** The whole count, when the dots do not show everyone. */
  count: string | null;
  /** The width of the dots and the number, centred on the tab. */
  content: number;
  /** The width of the whole tab. */
  width: number;
}

/**
 * A person's circle as `CircleDots` shows it under a card of the tree:
 * known persons first, then names, at most five, and the number of all
 * when there are more.
 */
export const circleRow = (size: CircleSize): CircleRow => {
  const total = size.known + size.names;
  const shown = Math.min(total, MAX_DOTS);
  const known = Math.min(size.known, shown);
  const dots = [
    ...Array.from({ length: known }, () => "known" as const),
    ...Array.from({ length: shown - known }, () => "name" as const),
  ];
  const count = total > shown ? String(total) : null;
  const countWidth = count
    ? CIRCLE_COUNT_GAP + estimateTextWidth(count, CIRCLE_FONT)
    : 0;
  const content =
    (shown - 1) * CIRCLE_STEP + CIRCLE_DOT_RADIUS * 2 + countWidth;
  return {
    content,
    count,
    dots,
    width: Math.max(content + TAB_PAD * 2, TAB_MIN_WIDTH),
  };
};

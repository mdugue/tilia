import type { CircleSize } from "../../person/circle";
import { estimateTextWidth } from "../layout/text";

/** At most this many dots, as on a card of the tree; a number says the rest. */
const MAX_DOTS = 5;
/** Distance between the centres of two dots. */
export const CIRCLE_STEP = 7.5;
export const CIRCLE_DOT_RADIUS = 2.5;
export const CIRCLE_FONT = 8;
const COUNT_GAP = 2;

/** What a row shows: a dot per person, filled for who is known. */
export interface CircleRow {
  dots: ("known" | "name")[];
  /** The whole count, when the dots do not show everyone. */
  count: string | null;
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
    ? COUNT_GAP + estimateTextWidth(count, CIRCLE_FONT)
    : 0;
  return { count, dots, width: shown * CIRCLE_STEP + countWidth };
};

import type { Life } from "../family/rows";
import { keyOf, stacked } from "./rows";
import type { TimeRow } from "./rows";

/*
 * Where everything stands on the years, at every zoom (ADR 020). Going
 * nearer pulls the years apart. The dots of a crowd grow by the same measure,
 * so that nobody changes their place among the others, and become faces; from
 * then on everybody gets a life of their own, with a name.
 */

/** Room at both ends, so that a line at the first year is not at the edge. */
export const EDGE = 20;
/** The heights of a generation's name, and of the axis, in pixels. */
export const HEAD = 44;
export const AXIS = 32;
/** A dot of the crowd with the room around it, and the room around them all. */
export const DOT = 5;
export const AROUND_CROWD = 16;
/** The room for "120 more" beside the dots, and for a line of it below. */
const WORDS = 128;
const WORDS_LINE = 26;
/** The height of a life from afar and close up. */
const LIFE = 30;
const TALL_LIFE = 40;

/** From this zoom on a life has a face, and its name inside the bar. */
export const FACED_LIVES = 2;
/** From this zoom on the dots of a crowd have grown into faces. */
export const FACED_CROWD = 3.6;
/** From this zoom on nobody is in a crowd any more. */
export const ALL_LIVES = 6;
export const CLOSEST = 10;

export interface Scale {
  from: number;
  /** Pixels one year takes. */
  scale: number;
  width: number;
}

/** How high a life is: it grows with the first steps of the zoom. */
export const lifeHeight = (zoom: number): number =>
  Math.min(TALL_LIFE, LIFE + (TALL_LIFE - LIFE) * (zoom - 1));

export interface Dot {
  personId: string;
  /** From the first year and from the top of the crowd, unzoomed. */
  x: number;
  y: number;
}

export interface CrowdLayout {
  dots: readonly Dot[];
  height: number;
  /** Where the dots begin and end. */
  first: number;
  last: number;
  /** Dots over all the years leave no side for the words: they stand below. */
  below: boolean;
}

/** A crowd from afar; closer it is the same, only larger. */
export const crowdLayout = (
  lives: readonly Life[],
  { from, scale, width }: Scale
): CrowdLayout => {
  const { dots, height } = stacked(lives, (year) => (year - from) * scale, DOT);
  const first = Math.min(...dots.map(({ x }) => x));
  const last = Math.max(...dots.map(({ x }) => x));
  return {
    below: first + EDGE < WORDS && last + EDGE > width - WORDS,
    dots: dots.map(({ personId, x, y }) => ({
      personId,
      x,
      y: height - y - DOT / 2,
    })),
    first,
    height,
    last,
  };
};

export interface TimeLayout {
  crowds: ReadonlyMap<string, CrowdLayout>;
  heights: readonly number[];
  rows: readonly TimeRow[];
  /** Where each row begins, and where the last one ends. */
  tops: readonly number[];
  zoom: number;
}

export const layoutAt = (
  rows: readonly TimeRow[],
  crowds: ReadonlyMap<string, CrowdLayout>,
  zoom: number
): TimeLayout => {
  const life = lifeHeight(zoom);
  const heightOf = (row: TimeRow): number => {
    if (row.kind === "life") {
      return life;
    }
    const crowd = crowds.get(keyOf(row));
    return crowd
      ? crowd.height * zoom + AROUND_CROWD + (crowd.below ? WORDS_LINE : 0)
      : HEAD;
  };
  const heights = rows.map(heightOf);
  const tops = [0];
  for (const [index, height] of heights.entries()) {
    tops.push((tops[index] ?? 0) + height);
  }
  return { crowds, heights, rows, tops, zoom };
};

/** What lies under the fingers, so that it can stay there. */
export interface Held {
  /** The row, and how far down in it. */
  key: string;
  share: number;
  /** Who is nearest, if the row itself goes. */
  personId: string | null;
  /**
   * In pixels from the first year. Beside the lives of the row it is their
   * beginning: going nearer leads to them, and not into the empty years.
   */
  x: number;
}

/** Where the lives of a row begin and end; nothing for a mere name. */
const reachOf = (
  { crowds, zoom }: TimeLayout,
  { from, scale }: Scale,
  row: TimeRow | undefined
): { end: number; start: number } | null => {
  if (row?.kind === "life") {
    return {
      end: (row.years.to - from) * scale,
      start: (row.years.from - from) * scale,
    };
  }
  const crowd = row && crowds.get(keyOf(row));
  return crowd ? { end: crowd.last * zoom, start: crowd.first * zoom } : null;
};

const nearestDot = (
  { dots }: CrowdLayout,
  x: number,
  y: number
): string | null => {
  let best: string | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const dot of dots) {
    const way = Math.hypot(dot.x - x, dot.y - y);
    if (way < least) {
      least = way;
      best = dot.personId;
    }
  }
  return best;
};

const rowAt = ({ rows, tops }: TimeLayout, y: number): number => {
  const after = tops.findIndex((top) => top > y);
  return after === -1 ? rows.length - 1 : Math.max(0, after - 1);
};

/** Reads who and what is at a place, `x` from the first year on. */
export const heldAt = (
  layout: TimeLayout,
  axis: Scale,
  { x, y }: { x: number; y: number }
): Held | null => {
  const { crowds, heights, rows, tops, zoom } = layout;
  const index = rowAt(layout, y);
  const row = rows[index];
  if (!row) {
    return null;
  }
  const down = y - (tops[index] ?? 0);
  const crowd = crowds.get(keyOf(row));
  let personId: string | null = null;
  if (crowd) {
    personId = nearestDot(crowd, x / zoom, (down - AROUND_CROWD / 2) / zoom);
  } else if (row.kind === "life") {
    ({ personId } = row);
  }
  // Under the name of a group come its lives.
  const reach =
    reachOf(layout, axis, row) ?? reachOf(layout, axis, rows[index + 1]);
  return {
    key: keyOf(row),
    personId,
    share: down / (heights[index] ?? 1),
    x: reach && (x < reach.start || x > reach.end) ? reach.start : x,
  };
};

/** Where what was held is now. */
export const placeOf = (
  { crowds, heights, rows, tops, zoom }: TimeLayout,
  { key, personId, share }: Held
): number | null => {
  const same = rows.findIndex((row) => keyOf(row) === key);
  if (same !== -1) {
    return (tops[same] ?? 0) + share * (heights[same] ?? 0);
  }
  for (const [index, row] of rows.entries()) {
    const top = tops[index] ?? 0;
    if (row.kind === "life" && row.personId === personId) {
      return top + (heights[index] ?? 0) / 2;
    }
    const dot = crowds
      .get(keyOf(row))
      ?.dots.find((one) => one.personId === personId);
    if (dot) {
      return top + AROUND_CROWD / 2 + dot.y * zoom;
    }
  }
  return null;
};

/**
 * Where the lives between two heights begin, on average: later ones are
 * further down, and the view follows them. Every row counts by how much of it
 * is there, so that this moves as smoothly as the hand.
 */
export const startBetween = (
  layout: TimeLayout,
  axis: Scale,
  top: number,
  bottom: number
): number | null => {
  const { heights, rows, tops } = layout;
  let sum = 0;
  let weight = 0;
  for (let index = rowAt(layout, top); index < rows.length; index += 1) {
    const start = tops[index] ?? 0;
    if (start >= bottom) {
      break;
    }
    const reach = reachOf(layout, axis, rows[index]);
    if (reach) {
      const end = Math.min(bottom, start + (heights[index] ?? 0));
      const part = Math.max(0, end - Math.max(top, start));
      sum += reach.start * part;
      weight += part;
    }
  }
  return weight > 0 ? sum / weight : null;
};

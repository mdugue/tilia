/*
 * The line a text runs along (`textPath`), measured: a canvas has no text
 * on a path, so each letter is placed by where the line is after so many
 * millimetres and which way it runs there. Reads what the names on a ring
 * are given: straight parts and arcs, in absolute coordinates.
 */

export interface TrackPoint {
  x: number;
  y: number;
  /** The way the line runs here, in radians. */
  angle: number;
}

export interface Track {
  length: number;
  /** The point `distance` along the line; past an end, on its tangent. */
  at: (distance: number) => TrackPoint;
}

export interface Part {
  length: number;
  at: (distance: number) => TrackPoint;
}

const lineOf = (x0: number, y0: number, x1: number, y1: number): Part => {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const angle = Math.atan2(y1 - y0, x1 - x0);
  return {
    at: (distance) => ({
      angle,
      x: x0 + Math.cos(angle) * distance,
      y: y0 + Math.sin(angle) * distance,
    }),
    length,
  };
};

const TURN = 2 * Math.PI;

/** An arc of a circle from one point to another (SVG's `A`, round). */
export const arcOf = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  radius: number,
  large: boolean,
  sweep: boolean
): Part => {
  const half = Math.hypot(to.x - from.x, to.y - from.y) / 2;
  // A radius too small for the two points is widened to reach, as SVG does.
  const r = Math.max(radius, half);
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const up = Math.sqrt(Math.max(0, r * r - half * half));
  // The centre lies to one side of the chord: which, the two flags say.
  const side = large === sweep ? -1 : 1;
  const along =
    half === 0
      ? { x: 0, y: 0 }
      : {
          x: (to.x - from.x) / (2 * half),
          y: (to.y - from.y) / (2 * half),
        };
  const cx = middle.x - side * along.y * up;
  const cy = middle.y + side * along.x * up;
  const start = Math.atan2(from.y - cy, from.x - cx);
  const end = Math.atan2(to.y - cy, to.x - cx);
  let turn = end - start;
  if (sweep && turn < 0) {
    turn += TURN;
  } else if (!sweep && turn > 0) {
    turn -= TURN;
  }
  const way = sweep ? 1 : -1;
  return {
    at: (distance) => {
      const angle = start + (way * distance) / r;
      return {
        angle: angle + (way * Math.PI) / 2,
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      };
    },
    length: Math.abs(turn) * r,
  };
};

const COMMAND = /(?<command>[MLA])(?<numbers>[^MLA]*)/gu;
const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/giu;
const ARC_NUMBERS = 7;
/** Anything but `M`, `L`, `A` and numbers. */
const UNREAD = /[^MLAe\d\s.,+-]/u;

/** The parts of `d`, or `null` where it holds what is not read here. */
const partsOf = (d: string): Part[] | null => {
  if (UNREAD.test(d)) {
    return null;
  }
  const parts: Part[] = [];
  let pen = { x: 0, y: 0 };
  for (const { groups } of d.matchAll(COMMAND)) {
    const numbers = (groups?.numbers?.match(NUMBER) ?? []).map(Number);
    if (groups?.command === "A") {
      for (let at = 0; at + ARC_NUMBERS <= numbers.length; at += ARC_NUMBERS) {
        const step = numbers.slice(at, at + ARC_NUMBERS);
        const [x = 0, y = 0] = step.slice(-2);
        parts.push(
          arcOf(pen, { x, y }, step[0] ?? 0, step[3] === 1, step[4] === 1)
        );
        pen = { x, y };
      }
    } else {
      for (let at = 0; at + 2 <= numbers.length; at += 2) {
        const [x = 0, y = 0] = numbers.slice(at);
        if (groups?.command === "L" || at > 0) {
          parts.push(lineOf(pen.x, pen.y, x, y));
        }
        pen = { x, y };
      }
    }
  }
  return parts;
};

export const trackOf = (d: string): Track | null => {
  const parts = partsOf(d)?.filter((part) => part.length > 0);
  if (!parts || parts.length === 0) {
    return null;
  }
  let length = 0;
  for (const part of parts) {
    length += part.length;
  }
  return {
    at: (distance) => {
      let left = distance;
      for (const part of parts.slice(0, -1)) {
        if (left <= part.length) {
          return part.at(left);
        }
        left -= part.length;
      }
      // oxlint-disable-next-line typescript/no-non-null-assertion -- `parts` is not empty
      return parts.at(-1)!.at(left);
    },
    length,
  };
};

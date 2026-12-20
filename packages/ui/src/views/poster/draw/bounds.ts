import type { Box } from "./matrix";
import { arcOf } from "./track";

/*
 * The box around a path, from its text: what lies outside the part of the
 * sheet being drawn is left out, and a press looks only at shapes whose
 * box it is in. A little too large does no harm; curves count with their
 * control points.
 */

// Not every letter is a command: the "e" of 5.5e-17 belongs to its number.
const COMMAND = /(?<command>[achlmqstvz])(?<numbers>[^achlmqstvz]*)/giu;
const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/giu;

/** How many numbers one step of a command takes. */
const TAKES: Readonly<Record<string, number>> = {
  a: 7,
  c: 6,
  h: 1,
  l: 2,
  m: 2,
  q: 4,
  s: 4,
  t: 2,
  v: 1,
};

/** An arc is looked at every so far round, in radians. */
const ARC_STEP = Math.PI / 12;

interface Pen {
  x: number;
  y: number;
}

const grown = (box: Box, x: number, y: number): void => {
  box.left = Math.min(box.left, x);
  box.right = Math.max(box.right, x);
  box.top = Math.min(box.top, y);
  box.bottom = Math.max(box.bottom, y);
};

const arcInto = (box: Box, from: Pen, to: Pen, n: readonly number[]): void => {
  const radius = n[0] ?? 0;
  const arc = arcOf(from, to, Math.abs(radius), n[3] === 1, n[4] === 1);
  const steps = Math.max(1, Math.ceil(arc.length / (radius * ARC_STEP || 1)));
  // Between two looks the arc bulges out a little further.
  const bulge = Math.abs(radius) * (1 - Math.cos(ARC_STEP / 2));
  for (let step = 0; step <= steps; step += 1) {
    const { x, y } = arc.at((arc.length * step) / steps);
    grown(box, x - bulge, y - bulge);
    grown(box, x + bulge, y + bulge);
  }
};

/** One step of `command` from `pen`; returns where the pen is then. */
const stepInto = (
  box: Box,
  command: string,
  pen: Pen,
  n: readonly number[]
): Pen => {
  const lower = command.toLowerCase();
  const relative = command === lower;
  const base = relative ? pen : { x: 0, y: 0 };
  if (lower === "h") {
    return { x: base.x + (n[0] ?? 0), y: pen.y };
  }
  if (lower === "v") {
    return { x: pen.x, y: base.y + (n[0] ?? 0) };
  }
  const to = { x: base.x + (n.at(-2) ?? 0), y: base.y + (n.at(-1) ?? 0) };
  if (lower === "a") {
    arcInto(box, pen, to, n);
  } else {
    // Control points of a curve: the curve stays inside them.
    for (let at = 0; at + 2 < n.length; at += 2) {
      grown(box, base.x + (n[at] ?? 0), base.y + (n[at + 1] ?? 0));
    }
  }
  return to;
};

/** The box around the path `d`; `null` for one that draws nothing. */
export const pathBox = (d: string): Box | null => {
  const box: Box = {
    bottom: Number.NEGATIVE_INFINITY,
    left: Number.POSITIVE_INFINITY,
    right: Number.NEGATIVE_INFINITY,
    top: Number.POSITIVE_INFINITY,
  };
  let pen: Pen = { x: 0, y: 0 };
  let start = pen;
  for (const { groups } of d.matchAll(COMMAND)) {
    const command = groups?.command ?? "";
    const lower = command.toLowerCase();
    if (lower === "z") {
      pen = start;
      continue;
    }
    const numbers = (groups?.numbers?.match(NUMBER) ?? []).map(Number);
    const takes = TAKES[lower] ?? numbers.length;
    for (let at = 0; at + takes <= numbers.length; at += takes) {
      pen = stepInto(box, command, pen, numbers.slice(at, at + takes));
      grown(box, pen.x, pen.y);
      if (lower === "m" && at === 0) {
        start = pen;
      }
    }
  }
  return box.left <= box.right ? box : null;
};

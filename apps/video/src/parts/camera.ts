// The camera over the recording, and the rules it keeps (see the skill
// `tutorial-videos`, "Camera"):
//
// - The wide shot, the whole browser window, is home. The camera comes
//   closer only where a viewer must read or find something small, and goes
//   back when the next thing to see is elsewhere.
// - Two distances besides it, `near` and `close`; no others, so the video
//   does not breathe in and out by small amounts.
// - A move has a reason: an action is about to happen, or its result
//   appears. It starts there and takes 1 to 1.5 s, longer for a longer way,
//   with a soft start and a softer landing.
// - Pan and zoom are one motion: the frame scales about the one point that
//   stays put on the screen, so the picture never swerves.
// - After a move the frame holds still for at least `HOLD_S`. Moves that
//   come closer than that, or would hardly change the picture, are left
//   out; `cameraProblems` names them, and a test keeps every tutorial free
//   of them.
import { Easing } from "remotion";

export type Distance = "wide" | "near" | "close";

/** From a moment of the recording on, where the camera looks (page pixels) and how close. */
export interface Shot {
  at: number;
  x: number;
  y: number;
  zoom: Distance;
}

/** How much larger than the wide shot each distance shows the window. */
export const DISTANCE: Record<Distance, number> = {
  close: 1.85,
  near: 1.45,
  wide: 1,
};

/** The browser window on the video at rest (pixels of a 1920 × 1080 video). */
export const WINDOW = { bar: 44, height: 864, top: 44, width: 1536 };
export const VIDEO = { height: 1080, width: 1920 };
/** Where on the video the camera's point lands close up: a little above the middle, clear of the caption. */
const FOCUS = { x: 0.5, y: 0.46 };
export const REST = { x: FOCUS.x * VIDEO.width, y: FOCUS.y * VIDEO.height };

const MOVE_S = { long: 1.5, short: 1 };
/** How long a frame holds still after a move before the next may start. */
export const HOLD_S = 2;
/** Below this, a move would change the picture too little to be worth it. */
const SMALL_MOVE = 0.12;

const EASE = Easing.bezier(0.45, 0, 0.2, 1);

/** The camera on the video at rest: the point it looks at (video pixels at rest) and how close. */
export interface View {
  x: number;
  y: number;
  z: number;
}

interface Move {
  at: number;
  length: number;
  from: View;
  to: View;
}

/**
 * Where the camera points along one axis. Close up, the whole window grows
 * past the edges of the video and stops where one of its edges would come
 * into view. On the way there from the window at rest, it slides to the
 * middle.
 */
const aim = (
  want: number,
  zoom: number,
  axis: { rest: number; start: number; size: number; frame: number }
): number => {
  const { rest, start, size, frame } = axis;
  const low = start + rest / zoom;
  const high = start + size - (frame - rest) / zoom;
  if (low <= high) {
    return Math.min(Math.max(want, low), high);
  }
  const center = start + size / 2;
  const fills = frame / size;
  const way =
    fills > 1 ? Math.min(Math.max((zoom - 1) / (fills - 1), 0), 1) : 1;
  const shown = center + (frame / 2 - center) * way;
  return center - (shown - rest) / zoom;
};

/** Page pixels to video pixels, the window at rest. */
export const pageToVideo = (
  point: { x: number; y: number },
  page: { width: number }
): { x: number; y: number } => {
  const fit = WINDOW.width / page.width;
  return {
    x: (VIDEO.width - WINDOW.width) / 2 + point.x * fit,
    y: WINDOW.top + WINDOW.bar + point.y * fit,
  };
};

const viewOf = (shot: Shot, page: { width: number }): View => {
  const z = DISTANCE[shot.zoom];
  const want = pageToVideo(shot, page);
  return {
    x: aim(want.x, z, {
      frame: VIDEO.width,
      rest: REST.x,
      size: WINDOW.width,
      start: (VIDEO.width - WINDOW.width) / 2,
    }),
    y: aim(want.y, z, {
      frame: VIDEO.height,
      rest: REST.y,
      size: WINDOW.bar + WINDOW.height,
      start: WINDOW.top,
    }),
    z,
  };
};

/** How far apart two views look: the way in widths of the closer frame, plus the change of zoom. */
const distance = (a: View, b: View): number =>
  Math.hypot(b.x - a.x, b.y - a.y) / (VIDEO.width / Math.max(a.z, b.z)) +
  Math.abs(Math.log(b.z / a.z));

/** The view a fraction `u` of the way: scaled about the point that stays put. */
const between = (a: View, b: View, u: number): View => {
  const z = a.z * (b.z / a.z) ** u;
  const same = Math.abs(Math.log(b.z / a.z)) < 1e-4;
  const w = same ? u : (1 - a.z / z) / (1 - a.z / b.z);
  return { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w, z };
};

const along = (move: Move, t: number): View => {
  const u = Math.min(Math.max((t - move.at) / move.length, 0), 1);
  return between(move.from, move.to, EASE(u));
};

const AT_REST: View = { ...REST, z: 1 };

/** The camera's moves, one for each shot after the first. */
export const planCamera = (
  shots: Shot[],
  page: { width: number }
): { start: View; moves: Move[] } => {
  const [first, ...rest] = shots.toSorted((a, b) => a.at - b.at);
  const start = first ? viewOf(first, page) : AT_REST;
  const moves: Move[] = [];
  let current = start;
  for (const shot of rest) {
    const last = moves.at(-1);
    // A move that starts before the last one ends takes over from where the camera is.
    const from = last ? along(last, shot.at) : current;
    const to = viewOf(shot, page);
    const way = Math.min(distance(from, to), 1);
    moves.push({
      at: shot.at,
      from,
      length: MOVE_S.short + (MOVE_S.long - MOVE_S.short) * way,
      to,
    });
    current = to;
  }
  return { moves, start };
};

export const viewAt = (
  camera: { start: View; moves: Move[] },
  t: number
): View => {
  const move = camera.moves.findLast((entry) => entry.at <= t);
  return move ? along(move, t) : camera.start;
};

/** Where the rules above are broken, in words. */
export const cameraProblems = (
  shots: Shot[],
  page: { width: number }
): string[] => {
  const problems: string[] = [];
  const { moves } = planCamera(shots, page);
  for (const [index, move] of moves.entries()) {
    const at = move.at.toFixed(2);
    if (distance(move.from, move.to) < SMALL_MOVE) {
      problems.push(`The move at ${at} s hardly changes the picture.`);
    }
    const next = moves[index + 1];
    if (next && next.at - (move.at + move.length) < HOLD_S) {
      problems.push(
        `The move at ${next.at.toFixed(2)} s comes less than ${HOLD_S} s after the one at ${at} s has landed.`
      );
    }
  }
  return problems;
};

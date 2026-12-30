/**
 * The pure parts of the canvas gestures: telling a mouse wheel from a
 * trackpad, how far one wheel step zooms, and how a drag runs out.
 */

import { settle } from "./placement";

type WheelSource = "mouse" | "trackpad";

/** What a wheel event says about itself. */
export interface WheelSample {
  deltaMode: number;
  deltaX: number;
  deltaY: number;
  timeStamp: number;
  /** The legacy value: multiples of 120 for a wheel with notches. */
  wheelDeltaY?: number;
}

export interface WheelMemory {
  source: WheelSource;
  timeStamp: number;
}

/** Events closer together than this belong to one gesture. */
const WHEEL_GESTURE_GAP = 200;
/** Pixels per event that only a wheel notch reaches at the start of a gesture. */
const NOTCH_PIXELS = 50;
/**
 * Pixels per line of a wheel on macOS, in Safari, WebKit and Chromium
 * alike: a notch of one line is 40 pixels.
 */
const MAC_LINE_PIXELS = 40;
/** macOS counts wheel lines in 16.16 fixed point. */
const MAC_LINE_STEPS = 65_536;
const LEGACY_NOTCH = 120;
/** A trackpad's legacy value is its pixel delta times this. */
const LEGACY_PIXEL_RATIO = 3;
const PIXEL_MODE = 0;
/** Slack for float rounding when a delta is checked for a pattern. */
const ROUNDING = 1e-6;

const isWhole = (value: number): boolean =>
  Math.abs(value - Math.round(value)) < ROUNDING;

const hasLegacyNotches = ({ deltaY, wheelDeltaY }: WheelSample): boolean => {
  if (wheelDeltaY === undefined || wheelDeltaY === 0) {
    return false;
  }
  const whole = wheelDeltaY % LEGACY_NOTCH === 0;
  const fromPixels =
    Math.abs(Math.abs(deltaY) * LEGACY_PIXEL_RATIO - Math.abs(wheelDeltaY)) < 1;
  return whole && !fromPixels;
};

/**
 * A wheel on macOS: Safari, the desktop app's WebKit and Chromium give it
 * as lines in 16.16 fixed point times 40, so a slow notch is 4.000244…
 * pixels and a full one 40. A trackpad or a Magic Mouse moves in whole
 * pixels, and its legacy value says nothing in WebKit, which makes this
 * the one sign there. A full line at the start of a gesture counts as a
 * notch, since two fingers start with a few pixels (larger steps are
 * notches anyway, `NOTCH_PIXELS`).
 */
const isMacNotch = ({ deltaY }: WheelSample): boolean => {
  const pixels = Math.abs(deltaY);
  return isWhole(pixels)
    ? pixels === MAC_LINE_PIXELS
    : isWhole((pixels * MAC_LINE_STEPS) / MAC_LINE_PIXELS);
};

/**
 * Whether a wheel event comes from a mouse wheel or from two fingers on a
 * trackpad. Browsers do not say, so this reads the signs: a wheel moves in
 * lines, in large or even steps along one axis, or on macOS in its own
 * fractions of a line; a trackpad starts with a few whole pixels and may
 * move sideways. One gesture keeps its first answer.
 */
export const wheelSource = (
  sample: WheelSample,
  previous: WheelMemory | null
): WheelSource => {
  if (previous && sample.timeStamp - previous.timeStamp < WHEEL_GESTURE_GAP) {
    return previous.source;
  }
  if (sample.deltaMode !== PIXEL_MODE) {
    return "mouse";
  }
  if (sample.deltaX !== 0) {
    return "trackpad";
  }
  const notch =
    Math.abs(sample.deltaY) >= NOTCH_PIXELS ||
    hasLegacyNotches(sample) ||
    isMacNotch(sample);
  return notch ? "mouse" : "trackpad";
};

/** How much one full notch of a mouse wheel zooms. */
const NOTCH_ZOOM = 1.2;
const PIXELS_PER_NOTCH = 100;
const LINES_PER_NOTCH = 3;
/** macOS sends a slow notch as a few pixels: it still has to be felt. */
const SMALLEST_NOTCH = 0.4;

/**
 * The zoom factor of one mouse wheel event: away from the user zooms in.
 * Reads the mode before the distance, which is what Firefox needs to
 * report lines as lines.
 */
export const wheelZoomFactor = ({ deltaMode, deltaY }: WheelSample): number => {
  if (deltaY === 0) {
    return 1;
  }
  const perNotch =
    deltaMode === PIXEL_MODE ? PIXELS_PER_NOTCH : LINES_PER_NOTCH;
  const notches = Math.min(
    1,
    Math.max(SMALLEST_NOTCH, Math.abs(deltaY) / perNotch)
  );
  return NOTCH_ZOOM ** (deltaY < 0 ? notches : -notches);
};

/** The viewport's own pinch (`viewport.wheel` with Ctrl), borrowed. */
const SMOOTH_LIMIT = 50;
const SMOOTH_RATE = 0.01;

/**
 * The zoom factor of a smooth wheel event (a trackpad, a Magic Mouse) when
 * scrolling is set to zoom: as gentle as a pinch, since such a device sends
 * a stream of small steps.
 */
export const smoothZoomFactor = ({ deltaY }: WheelSample): number => {
  const pixels = Math.max(-SMOOTH_LIMIT, Math.min(SMOOTH_LIMIT, deltaY));
  return Math.exp(-pixels * SMOOTH_RATE);
};

/**
 * Whether a mouse moves without a button. A press on somebody whose release
 * went elsewhere (over the edge of the canvas, to a menu of the system) is
 * over then, and must not become a drag that nobody holds.
 */
export const isLetGo = ({
  buttons,
  pointerType,
}: Pick<PointerEvent, "buttons" | "pointerType">): boolean =>
  pointerType === "mouse" && buttons === 0;

/** Where the view was at a moment of a drag, in screen pixels. */
export interface DragSample {
  time: number;
  x: number;
  y: number;
}

export interface Velocity {
  /** Screen pixels per millisecond. */
  x: number;
  y: number;
}

/** Only the last moments of a drag say how fast it was let go. */
const VELOCITY_WINDOW = 100;
/** A hand that rested this long before letting go meant to stop. */
const REST_BEFORE_RELEASE = 60;
const SLOWEST_COAST = 0.15;
/** No flick sends the tree further than this, in pixels per millisecond. */
const FASTEST_COAST = 4;

/**
 * The speed a drag is let go with, or `null` when it was put down rather
 * than thrown.
 */
export const releaseVelocity = (
  samples: readonly DragSample[],
  releasedAt: number
): Velocity | null => {
  const last = samples.at(-1);
  if (!last || releasedAt - last.time > REST_BEFORE_RELEASE) {
    return null;
  }
  const first = samples.find(
    (sample) => last.time - sample.time <= VELOCITY_WINDOW
  );
  if (!first || last.time === first.time) {
    return null;
  }
  const elapsed = last.time - first.time;
  const x = (last.x - first.x) / elapsed;
  const y = (last.y - first.y) / elapsed;
  const speed = Math.hypot(x, y);
  if (speed < SLOWEST_COAST) {
    return null;
  }
  const limit = Math.min(1, FASTEST_COAST / speed);
  return { x: x * limit, y: y * limit };
};

/** How quickly a coast loses its speed: the time to fall to about a third. */
const COAST_TIME = 220;
const COAST_END = 0.02;

/**
 * One frame of running out: how far to move in `elapsed` milliseconds and
 * the speed left afterwards, `null` once it has come to rest.
 */
export const coastStep = (
  velocity: Velocity,
  elapsed: number
): { dx: number; dy: number; velocity: Velocity | null } => {
  const decay = Math.exp(-elapsed / COAST_TIME);
  // The distance covered while the speed falls from 1 to `decay`.
  const reach = COAST_TIME * (1 - decay);
  const next = { x: velocity.x * decay, y: velocity.y * decay };
  return {
    dx: velocity.x * reach,
    dy: velocity.y * reach,
    velocity: Math.hypot(next.x, next.y) < COAST_END ? null : next,
  };
};

/** How much of the frame the content keeps covered, along each axis. */
const KEPT_IN_VIEW = 0.5;

/**
 * The offset along one axis that keeps content in sight: the content,
 * which spans `from` to `to` before the offset, covers at least half of a
 * frame of that length, or shows whole when it is smaller than that.
 */
export const keepInView = (
  offset: number,
  from: number,
  to: number,
  frame: number
): number => {
  const kept = Math.min(to - from, frame * KEPT_IN_VIEW);
  return Math.min(frame - kept - from, Math.max(kept - to, offset));
};

/**
 * The offset along one axis of a picture that is looked at: centred while
 * it is smaller than the frame, else without empty room at an edge.
 */
export const keepAtEdges = (
  offset: number,
  from: number,
  to: number,
  frame: number
): number => settle(offset, from, to, 1, frame, 0);

/** Items this much further than the nearest row still belong to it. */
const ROW_SLACK = 1.25;

/**
 * Up and down go row by row: to the nearest row in that direction and, in
 * it, to the item closest sideways. A tree is laid out in rows, and the
 * partners above a union sit to its left and right, so "the nearest item
 * straight ahead" would skip them for a grandparent.
 */
export const rowStep = (
  from: { x: number; y: number },
  spots: readonly { key: string; x: number; y: number }[],
  down: boolean
): string | undefined => {
  const ahead = spots
    .map((spot) => ({
      aside: Math.abs(spot.x - from.x),
      far: down ? spot.y - from.y : from.y - spot.y,
      key: spot.key,
    }))
    .filter((spot) => spot.far > 1);
  const nearest = Math.min(...ahead.map((spot) => spot.far));
  let best: { key: string; aside: number } | undefined;
  for (const spot of ahead) {
    const inRow = spot.far <= nearest * ROW_SLACK;
    if (inRow && (!best || spot.aside < best.aside)) {
      best = spot;
    }
  }
  return best?.key;
};

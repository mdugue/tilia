import { useLayoutEffect, useState } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { cssEasing, cssMs } from "../../lib/css-token";

/*
 * How every tree variant gets from one picture to the next: what leaves
 * fades first, the rest glides, and what is new appears as it arrives.
 * A variant plans what moves (`graph/layout/motion.ts`, `fan/motion.ts`)
 * and says how one moment of the way looks; the beats and the clock are
 * the same for all of them.
 */

/**
 * A length token of styles.css in milliseconds, read where the motion
 * starts; `fallback` where no style sheet is (tests, a server).
 */
const tokenMs = (name: string, fallback: number): number =>
  typeof document === "undefined"
    ? fallback
    : cssMs(getComputedStyle(document.documentElement), name) || fallback;

/** How long the glide takes: `--urahn-glide`. */
const glideMs = (): number => tokenMs("--urahn-glide", 240);
/**
 * What leaves fades for this long before the rest moves: `--urahn-quick`,
 * as long as the fade of `[data-figure="leaving"]` in styles.css.
 */
const exitMs = (): number => tokenMs("--urahn-quick", 120);
/** New parts appear over the last part of the move. */
const ENTER_FROM = 0.45;

/** Above this many parts a new picture is shown at once. */
export const MOTION_LIMIT = 900;

const easeOut = (time: number): number => 1 - (1 - time) ** 3;

/** The curve of the glide: `--urahn-ease-move`, as the canvas moves. */
const moveEasing = (): ((time: number) => number) =>
  typeof document === "undefined"
    ? easeOut
    : cssEasing(
        getComputedStyle(document.documentElement),
        "--urahn-ease-move",
        easeOut
      );

/** How far a new part has appeared at `time` (0 to 1) of the glide. */
const enterOpacity = (
  time: number,
  from = ENTER_FROM,
  span = 1 - from
): number => Math.min(1, Math.max(0, (time - from) / span));

/** A part marked `data-grow` grows from this much of its size as it appears. */
const GROW_FROM = 0.55;

type Styled = HTMLElement | SVGElement;

const isStyled = (element: Element | null | undefined): element is Styled =>
  element instanceof HTMLElement || element instanceof SVGElement;

/** What is new in a picture and appears as the rest arrives. */
export interface Appearing {
  /** Shows them as they are at `time` (0 to 1) of the glide. */
  at: (time: number) => void;
  /** Leaves them as they were drawn, and lets go of them. */
  arrive: () => void;
}

/** How new parts come: when they begin, and how far apart. */
export interface AppearOptions {
  /** The moment of the glide (0 to 1) the first part begins to appear. */
  from?: number;
  /**
   * Spreads the parts over this much of the glide, one after another in
   * their order, so a ring fills from its start rather than all at once.
   */
  spread?: number;
}

/**
 * The new parts of a picture, for the `show` of its `glide`. A part
 * marked `data-grow` also grows from its centre as it appears.
 */
export const appearing = (
  elements: Iterable<Element | null | undefined>,
  { from = ENTER_FROM, spread = 0 }: AppearOptions = {}
): Appearing => {
  const parts = [...elements].filter(isStyled);
  const span = 1 - from - spread;
  const last = Math.max(1, parts.length - 1);
  const shown: string[] = [];
  return {
    arrive: () => {
      for (const part of parts) {
        part.style.removeProperty("opacity");
        part.style.removeProperty("scale");
      }
      parts.length = 0;
    },
    at: (time) => {
      for (const [index, part] of parts.entries()) {
        const amount = enterOpacity(time, from + (spread * index) / last, span);
        const opacity = String(amount);
        if (opacity !== shown[index]) {
          shown[index] = opacity;
          part.style.setProperty("opacity", opacity);
          if (part.dataset.grow !== undefined) {
            const grown = GROW_FROM + (1 - GROW_FROM) * easeOut(amount);
            part.style.setProperty("scale", String(grown));
          }
        }
      }
    },
  };
};

/** What leaves: it fades before the next picture comes. */
export const LEAVING =
  "pointer-events-none opacity-0 transition-opacity duration-100 ease-linear";

export interface Point {
  x: number;
  y: number;
}

/** The elements under `root` that carry `data-<name>`, by its value. */
export const byData = <E extends Element>(
  root: Element,
  name: string
): Map<string, E> => {
  const found = new Map<string, E>();
  for (const element of root.querySelectorAll<E>(`[data-${name}]`)) {
    found.set(element.getAttribute(`data-${name}`) ?? "", element);
  }
  return found;
};

export interface Move<Value> {
  from: Value;
  to: Value;
}

export const mix = (from: number, to: number, progress: number): number =>
  from + (to - from) * progress;

export const mixPoint = (
  { from, to }: Move<Point>,
  progress: number
): Point => ({
  x: mix(from.x, to.x, progress),
  y: mix(from.y, to.y, progress),
});

/** A line on its way; a point the old line did not have stays put. */
export const mixRoute = (
  { from, to }: Move<Point[]>,
  progress: number
): Point[] =>
  to.map((point, index) =>
    mixPoint({ from: from[index] ?? point, to: point }, progress)
  );

/**
 * Shows the next picture in two beats: first what it no longer has fades
 * from the old one (`leaving`), then the new one is shown and the variant
 * moves the rest. `goneOf` says what fades, or `null` when nothing does:
 * the new picture is then shown at once, as with reduced motion.
 */
export const useStaged = <Value, Gone>(
  latest: Value,
  none: Gone,
  goneOf: (shown: Value, next: Value) => Gone | null
): { shown: Value; leaving: Gone } => {
  const [shown, setShown] = useState(latest);
  const [leaving, setLeaving] = useState(none);
  const [target, setTarget] = useState(latest);

  if (target !== latest) {
    setTarget(latest);
    const gone = prefersReducedMotion() ? null : goneOf(shown, latest);
    setLeaving(gone ?? none);
    if (gone === null) {
      setShown(latest);
    }
  }

  useLayoutEffect(() => {
    const timer =
      leaving === none
        ? undefined
        : setTimeout(() => {
            setLeaving(none);
            setShown(target);
          }, exitMs());
    return () => {
      clearTimeout(timer);
    };
  }, [leaving, none, target]);

  return { leaving, shown };
};

/**
 * Runs one glide: `show` draws the moment `progress` (eased, 0 to 1) at
 * `time` (0 to 1) of the way, frame by frame, and `arrive` ends it;
 * `duration` is for a second beat that is longer than the usual glide.
 * Returns how to break it off where it is.
 */
export const glide = (
  show: (progress: number, time: number) => void,
  arrive: () => void,
  duration = glideMs()
): (() => void) => {
  const start = performance.now();
  const ease = moveEasing();
  let frame = 0;
  const step = (now: number): void => {
    // A frame can carry a time from before the start.
    const time = Math.min(1, Math.max(0, now - start) / duration);
    if (time < 1) {
      show(ease(time), time);
      frame = requestAnimationFrame(step);
    } else {
      arrive();
    }
  };
  show(0, 0);
  frame = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(frame);
  };
};

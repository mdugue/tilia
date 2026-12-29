import { useSyncExternalStore } from "react";

/*
 * A moment that can be played: seconds of a journey, years of a family.
 * One number, so whatever shows it (a line, a pin, a slider, a sentence)
 * works out its picture from that number alone and all of them agree.
 */

export interface Playhead {
  now: () => number;
  isPlaying: () => boolean;
  /** Runs from where it stands, or from the start once it is at the end. */
  play: () => void;
  pause: () => void;
  /** Puts it to a moment; it goes on from there if it was running. */
  seek: (to: number) => void;
  /** Called at every change: a frame, a jump, a start, a stop. */
  subscribe: (listener: () => void) => () => void;
}

export interface PlayheadOptions {
  from: number;
  to: number;
  /** How much goes by in one second. */
  perSecond: number;
  /** Called once it has run to the end by itself. */
  onEnd?: () => void;
}

const SECOND = 1000;
/** A tab that was away does not skip what happened meanwhile. */
const LONGEST_FRAME = 100;

export const createPlayhead = ({
  from,
  to,
  perSecond,
  onEnd,
}: PlayheadOptions): Playhead => {
  let at = from;
  let frame = 0;
  let last = 0;
  const listeners = new Set<() => void>();
  const tell = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };
  const pause = (): void => {
    if (frame !== 0) {
      cancelAnimationFrame(frame);
      frame = 0;
      tell();
    }
  };
  const step = (time: number): void => {
    const passed = Math.min(LONGEST_FRAME, Math.max(0, time - last));
    last = time;
    at = Math.min(to, at + (passed / SECOND) * perSecond);
    if (at >= to) {
      frame = 0;
      tell();
      onEnd?.();
      return;
    }
    frame = requestAnimationFrame(step);
    tell();
  };
  return {
    isPlaying: () => frame !== 0,
    now: () => at,
    pause,
    play: () => {
      if (frame !== 0) {
        return;
      }
      if (at >= to) {
        at = from;
      }
      last = performance.now();
      frame = requestAnimationFrame(step);
      tell();
    },
    seek: (next) => {
      at = Math.max(from, Math.min(to, next));
      tell();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

/**
 * A part of the moment for React: drawn again only when `pick` gives
 * something else (the year, not the hundredth of it).
 */
export const usePlayheadValue = <Value extends string | number | boolean>(
  playhead: Playhead,
  pick: (playhead: Playhead) => Value
): Value => useSyncExternalStore(playhead.subscribe, () => pick(playhead));

import { create } from "zustand";

import { personKey } from "./types";

/*
 * Which part of a tree is pointed at: by the pointer, by the keyboard, or by
 * a finger that rested on it. A store, so that pointing draws only the lines
 * and notes anew that change with it.
 */

interface Pointed {
  hovered: string | null;
  focused: string | null;
  /** Touch has no hover: the part a finger rested on, until the next touch. */
  held: string | null;
}

const NOTHING: Pointed = { focused: null, held: null, hovered: null };

const usePointing = create<Pointed>(() => NOTHING);

/**
 * Marks a part, or takes that back when it is left. The three are kept
 * apart, so the pointer passing by does not take the mark from the focus.
 */
export const setPointed = (
  by: keyof Pointed,
  key: string,
  on: boolean
): void => {
  if (on) {
    usePointing.setState(
      by === "hovered" ? { held: null, hovered: key } : { [by]: key }
    );
  } else if (usePointing.getState()[by] === key) {
    // Otherwise it was left after the next one was already entered.
    usePointing.setState({ [by]: null });
  }
};

/** The next touch, wherever: what was held is let go. */
export const letGo = (): void => {
  if (usePointing.getState().held !== null) {
    usePointing.setState({ held: null });
  }
};

/** Another tree: nothing on it is pointed at yet. */
export const clearPointed = (): void => {
  usePointing.setState(NOTHING);
};

/**
 * The part among `shown` that is pointed at. One that left the picture under
 * the pointer never said so, so only what is still shown counts.
 */
export const usePointed = (shown: {
  has: (key: string) => boolean;
}): string | null =>
  usePointing(
    ({ focused, held, hovered }) =>
      [hovered, held, focused].find((key) => key !== null && shown.has(key)) ??
      null
  );

/** Whether this is another place of the person who is pointed at. */
export const usePointedElsewhere = (key: string, personId: string): boolean =>
  usePointing(({ focused, held, hovered }) => {
    const at = hovered ?? held ?? focused;
    return (
      at !== null && at !== key && at.split("#")[0] === personKey(personId)
    );
  });

import { create } from "zustand";

import { personKey } from "./types";

/*
 * Which part of a tree is pointed at: by the pointer, by the keyboard, by a
 * finger that rested on it, or from the list of names beside it. A store, so that pointing draws only the lines
 * and notes anew that change with it.
 */

interface Pointed {
  hovered: string | null;
  focused: string | null;
  /** Touch has no hover: the part a finger rested on, until the next touch. */
  held: string | null;
  /** Their name is pointed at in the list beside the picture. */
  named: string | null;
}

const NOTHING: Pointed = {
  focused: null,
  held: null,
  hovered: null,
  named: null,
};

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
  // The name beside the picture was pressed, and is still pointed at.
  usePointing.setState(({ named }) => ({ ...NOTHING, named }));
};

/**
 * The part among `shown` that is pointed at. One that left the picture under
 * the pointer never said so, so only what is still shown counts.
 */
export const usePointed = (shown: {
  has: (key: string) => boolean;
}): string | null =>
  usePointing(
    ({ focused, held, hovered, named }) =>
      [hovered, held, named === null ? null : personKey(named), focused].find(
        (key) => key !== null && shown.has(key)
      ) ?? null
  );

/** The name that is pointed at in the list beside the picture. */
export const setNamed = (personId: string | null): void => {
  usePointing.setState({ named: personId });
};

/** Whose name is pointed at in the list beside the picture. */
export const useNamed = (): string | null => usePointing(({ named }) => named);

/** Whether one of these is the person whose name is pointed at. */
export const useIsNamed = (personIds: readonly string[]): boolean =>
  usePointing(({ named }) => named !== null && personIds.includes(named));

/**
 * Whether this is another place of the person who is pointed at, or any
 * place of the one whose name is.
 */
export const usePointedElsewhere = (key: string, personId: string): boolean =>
  usePointing(({ focused, held, hovered, named }) => {
    if (named === personId) {
      return true;
    }
    const at = hovered ?? held ?? focused;
    const same =
      at !== null && at !== key && (at.split("#")[0] ?? "") === `p:${personId}`;
    return same;
  });

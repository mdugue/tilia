import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { motionTokens } from "../../lib/css-token";
import { prefersReducedMotion } from "../canvas/canvas";

/*
 * Rows that stay glide to their new places when a list is narrowed or
 * sorted by a click (a filter, a view, a column); rows that come fade in
 * where they will stand. Only what is rendered moves, so a register of
 * thousands moves its twenty visible rows. Typing in the search changes no
 * key and stays still: a list that moves under every letter only flickers.
 */

/** The attribute that names a row for the glide (`data-glide`): its record's id. */
const GLIDE_ATTRIBUTE = "data-glide";

interface Measured {
  id: string;
  row: HTMLElement;
  /** Where the row stands, measured from the top of the content. */
  at: number;
  /** Whether the row is in sight, not only kept by the overscan. */
  seen: boolean;
}

/** Every named row with its place, all read before anything moves. */
const measure = (scroller: HTMLElement): Measured[] => {
  const frame = scroller.getBoundingClientRect();
  const top = frame.top - scroller.scrollTop;
  return [
    ...scroller.querySelectorAll<HTMLElement>(`[${GLIDE_ATTRIBUTE}]`),
  ].map((row) => {
    const box = row.getBoundingClientRect();
    return {
      at: box.top - top,
      id: row.getAttribute(GLIDE_ATTRIBUTE) ?? "",
      row,
      seen: box.bottom > frame.top && box.top < frame.bottom,
    };
  });
};

/**
 * Where each row in sight stands. Rows the overscan keeps out of sight are
 * left out: one that comes from there appears in place instead of flying in
 * from afar.
 */
const placesOf = (rows: readonly Measured[]): Map<string, number> =>
  new Map(rows.filter((row) => row.seen).map((row) => [row.id, row.at]));

const glideRows = (
  rows: readonly Measured[],
  before: ReadonlyMap<string, number>
): void => {
  const { ease: easing, easeMove: moving, fade, glide } = motionTokens();
  const still = prefersReducedMotion();
  for (const { at, id, row } of rows) {
    const was = before.get(id);
    if (was === undefined) {
      row.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: still ? 0 : glide / 3,
        duration: fade,
        easing,
        fill: "backwards",
      });
    } else if (!still && Math.abs(was - at) >= 1) {
      // `translate`, not `transform`: a list places its rows with a transform.
      row.animate([{ translate: `0 ${was - at}px` }, { translate: "0 0" }], {
        duration: glide,
        easing: moving,
      });
    }
  }
};

/** Where each row in sight stands now, or nothing while there is no list. */
const placesNow = (scroller: HTMLElement | null): Map<string, number> | null =>
  scroller ? placesOf(measure(scroller)) : null;

/** Whether two glide keys name the same list; an array is compared item by item. */
const sameKey = (one: unknown, other: unknown): boolean => {
  if (Object.is(one, other)) {
    return true;
  }
  if (!(Array.isArray(one) && Array.isArray(other))) {
    return false;
  }
  return (
    one.length === other.length &&
    one.every((item, index) => Object.is(item, other[index]))
  );
};

/**
 * Glides the rows named with `data-glide` inside `scrollRef` whenever
 * `key` changes. Pass a value that changes only on a deliberate change of
 * what the list shows, never on a keystroke; an array counts as changed
 * when one of its items does, so it need not be memoised.
 */
export const useRowGlide = (
  scrollRef: RefObject<HTMLElement | null>,
  key: unknown
): void => {
  const shownKey = useRef(key);
  const before = useRef<Map<string, number> | null>(null);
  // The old places are read while the change renders, when the rows still
  // stand where they were: once React commits, they are gone. Reading them
  // only then spares every other commit (a scroll renders the list too) a
  // read of every row. A render that React throws away reads nothing wrong:
  // the next one reads again, and the rows have not moved in between.
  // oxlint-disable-next-line react/refs -- compares with the key of the last commit
  const changed = !sameKey(shownKey.current, key);
  if (changed) {
    // oxlint-disable-next-line react/refs -- the rows as committed, like getSnapshotBeforeUpdate
    before.current = placesNow(scrollRef.current);
  }
  useLayoutEffect(() => {
    if (!changed) {
      return;
    }
    shownKey.current = key;
    const places = before.current;
    before.current = null;
    const scroller = scrollRef.current;
    if (places && scroller) {
      // A list that grew renders its new rows in a second commit, right
      // after this one (the virtualizer reads them in a layout effect). A
      // microtask runs after that and still before anything is painted.
      queueMicrotask(() => {
        glideRows(measure(scroller), places);
      });
    }
  });
};

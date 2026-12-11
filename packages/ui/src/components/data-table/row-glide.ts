import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { cssMs, cssToken } from "../../lib/css-token";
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
  const root = getComputedStyle(document.documentElement);
  const easing = cssToken(root, "--urahn-ease", "ease-out");
  const glide = cssMs(root, "--urahn-glide");
  const fade = cssMs(root, "--urahn-fade");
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
        easing,
      });
    }
  }
};

/**
 * Glides the rows named with `data-glide` inside `scrollRef` whenever
 * `key` changes. Pass a value that changes only on a deliberate change of
 * what the list shows, never on a keystroke.
 */
export const useRowGlide = (
  scrollRef: RefObject<HTMLElement | null>,
  key: unknown
): void => {
  const places = useRef<Map<string, number> | null>(null);
  const shownKey = useRef(key);
  // After every commit: the next change compares with what stands now. The
  // old places cannot be read later, once React has put the new rows in.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) {
      return;
    }
    const rows = measure(scroller);
    if (shownKey.current !== key && places.current) {
      glideRows(rows, places.current);
    }
    shownKey.current = key;
    places.current = placesOf(rows);
  });
};

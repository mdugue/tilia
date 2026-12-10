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

/** The attribute that names a row for the glide: its record's id. */
export const GLIDE_ATTRIBUTE = "data-glide";

const rowsIn = (scroller: HTMLElement): HTMLElement[] => [
  ...scroller.querySelectorAll<HTMLElement>(`[${GLIDE_ATTRIBUTE}]`),
];

/**
 * Where each named row stands, measured from the top of the content. Rows
 * the overscan keeps out of sight are left out: one that comes from there
 * appears in place instead of flying in from afar.
 */
const placesOf = (scroller: HTMLElement): Map<string, number> => {
  const places = new Map<string, number>();
  const frame = scroller.getBoundingClientRect();
  const top = frame.top - scroller.scrollTop;
  for (const row of rowsIn(scroller)) {
    const id = row.getAttribute(GLIDE_ATTRIBUTE);
    const box = row.getBoundingClientRect();
    if (id && box.bottom > frame.top && box.top < frame.bottom) {
      places.set(id, box.top - top);
    }
  }
  return places;
};

const glideRows = (
  scroller: HTMLElement,
  before: ReadonlyMap<string, number>
): void => {
  const root = getComputedStyle(document.documentElement);
  const easing = cssToken(root, "--urahn-ease", "ease-out");
  const glide = cssMs(root, "--urahn-glide");
  const fade = cssMs(root, "--urahn-fade");
  const still = prefersReducedMotion();
  const top = scroller.getBoundingClientRect().top - scroller.scrollTop;
  // All places are read before the first animation starts.
  const rows = rowsIn(scroller).map((row) => ({
    at: row.getBoundingClientRect().top - top,
    row,
    was: before.get(row.getAttribute(GLIDE_ATTRIBUTE) ?? ""),
  }));
  for (const { at, row, was } of rows) {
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
 * Glides the rows named with `GLIDE_ATTRIBUTE` inside `scrollRef` whenever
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
    if (shownKey.current !== key && places.current) {
      glideRows(scroller, places.current);
    }
    shownKey.current = key;
    places.current = placesOf(scroller);
  });
};

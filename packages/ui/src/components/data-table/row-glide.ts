import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

/*
 * Rows that stay glide to their new places when a list is narrowed or
 * sorted by a click (a filter, a view, a column); rows that come fade in
 * where they will stand. Only what is rendered moves, so a register of
 * thousands moves its twenty visible rows. Typing in the search changes no
 * key and stays still: a list that moves under every letter only flickers.
 */

/** The attribute that names a row for the glide: its record's id. */
export const GLIDE_ATTRIBUTE = "data-glide";

const token = (name: string, fallback: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
  fallback;

/** A length such as "240ms" in milliseconds. */
const milliseconds = (value: string): number =>
  Number(value.replace("ms", "")) || 0;

/**
 * Where each named row stands, measured from the top of the content. Rows
 * the overscan keeps out of sight are left out: one that comes from there
 * appears in place instead of flying in from afar.
 */
const placesOf = (scroller: HTMLElement): Map<string, number> => {
  const places = new Map<string, number>();
  const frame = scroller.getBoundingClientRect();
  const top = frame.top - scroller.scrollTop;
  for (const row of scroller.querySelectorAll<HTMLElement>(
    `[${GLIDE_ATTRIBUTE}]`
  )) {
    const id = row.getAttribute(GLIDE_ATTRIBUTE);
    const box = row.getBoundingClientRect();
    if (id && box.bottom > frame.top && box.top < frame.bottom) {
      places.set(id, box.top - top);
    }
  }
  return places;
};

const reducedMotion = (): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const glideRows = (
  scroller: HTMLElement,
  before: ReadonlyMap<string, number>
): void => {
  const ease = token("--urahn-ease", "ease-out");
  const glide = milliseconds(token("--urahn-glide", "240ms"));
  const fade = milliseconds(token("--urahn-fade", "160ms"));
  const still = reducedMotion();
  const top = scroller.getBoundingClientRect().top - scroller.scrollTop;
  for (const row of scroller.querySelectorAll<HTMLElement>(
    `[${GLIDE_ATTRIBUTE}]`
  )) {
    const id = row.getAttribute(GLIDE_ATTRIBUTE);
    const was = id === null ? undefined : before.get(id);
    if (was === undefined) {
      row.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: still ? 0 : glide / 3,
        duration: fade,
        easing: ease,
        fill: "backwards",
      });
      continue;
    }
    const delta = was - (row.getBoundingClientRect().top - top);
    if (Math.abs(delta) < 1 || still) {
      continue;
    }
    // `translate`, not `transform`: a list places its rows with a transform.
    row.animate([{ translate: `0 ${delta}px` }, { translate: "0 0" }], {
      duration: glide,
      easing: ease,
    });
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
  // After every commit: the next change compares with what stands now.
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

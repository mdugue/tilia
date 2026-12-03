import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { historyEntry } from "../state/router";

/*
 * A page that is come back to stands where it was left, as a browser does
 * it for a document: the place belongs to the entry of the history, so the
 * same page opened anew starts at its top. Without this, a record that
 * closes has no place to close into (docs/adr/009).
 */
const places = new Map<string, number>();

/** Forgets all places, when another project is opened. */
export const resetScrollPlaces = (): void => {
  places.clear();
};

/**
 * Keeps how far the element was scrolled, per history entry. `page` is what
 * the element shows, so a component that stays for the next record starts
 * to count anew; `part` tells apart two scrolling elements of one page.
 */
export const useScrollPlace = <T extends HTMLElement>(
  page: string,
  part = "page"
): RefObject<T | null> => {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const scroller = ref.current;
    const key = `${historyEntry()}/${page}/${part}`;
    const top = places.get(key);
    if (scroller && top) {
      scroller.scrollTop = top;
    }
    const remember = () => {
      places.set(key, scroller?.scrollTop ?? 0);
    };
    scroller?.addEventListener("scroll", remember, { passive: true });
    return () => {
      scroller?.removeEventListener("scroll", remember);
    };
  }, [page, part]);
  return ref;
};

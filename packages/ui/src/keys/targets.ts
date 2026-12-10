import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

/*
 * Where the keys of a list page lead: its search field (`/`, Cmd/Ctrl+F)
 * and its rows (Arrow Down out of the search, Escape on an empty search).
 * A page has at most one of each; the newest one mounted counts.
 */

let search: RefObject<HTMLInputElement | null> | null = null;
let list: (() => void) | null = null;

/** Focuses the page's search field; `false` if the page has none. */
export const focusSearch = (): boolean => {
  const field = search?.current;
  if (!field) {
    return false;
  }
  field.focus();
  field.select();
  return true;
};

/** Moves focus to the list's current row; `false` without a list. */
export const focusList = (): boolean => {
  if (!list) {
    return false;
  }
  list();
  return true;
};

/** Makes a field the page's search field while it is mounted. */
export const useSearchTarget = (
  ref: RefObject<HTMLInputElement | null>
): void => {
  // Bound as the page stands, so `/` pressed at once finds the field.
  useLayoutEffect(() => {
    search = ref;
    return () => {
      if (search === ref) {
        search = null;
      }
    };
  }, [ref]);
};

/** Makes a list the page's list while it is mounted. */
export const useListTarget = (focus: () => void): void => {
  const latest = useRef(focus);
  useLayoutEffect(() => {
    latest.current = focus;
  });
  useLayoutEffect(() => {
    const mine = () => {
      latest.current();
    };
    list = mine;
    return () => {
      if (list === mine) {
        list = null;
      }
    };
  }, []);
};

/** Whether the page has a search field, so `/` has somewhere to go. */
export const hasSearchTarget = (): boolean =>
  (search?.current ?? null) !== null;

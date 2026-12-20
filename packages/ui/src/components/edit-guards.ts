import { matchesShortcut } from "@ui-sdk/core";
import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { guardNavigation, parseRoute } from "../state/router";
import type { Leaving, Route } from "../state/router";

interface Guards {
  /** `false` while the page is read: then nothing is guarded or listened to. */
  active?: boolean;
  /** Whether a closing window would lose something. */
  dirty: boolean;
  /**
   * Asked before the page is left, with the place that is next where it
   * is known and the way that leads there. It is asked without changes
   * too: the page may lead on to another place than the one asked for.
   */
  confirmLeave: (to: Route | null, how: Leaving) => Promise<boolean>;
  /** A place that belongs to what is edited: a link there is not held up. */
  stays?: (to: Route) => boolean;
}

/** The in-app address a plain press on a link leads to, if it is one. */
export const hashLinkOf = (event: MouseEvent): string | null => {
  const plain =
    event.button === 0 &&
    !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
  if (!(plain && event.target instanceof Element)) {
    return null;
  }
  return event.target.closest('a[href^="#/"]')?.getAttribute("href") ?? null;
};

// Under a dialog the save shortcut rests; the browser's own "save page"
// must not take its place. Runs after ui-sdk's listener on the document.
const keepFromSavingPage = (event: KeyboardEvent): void => {
  if (matchesShortcut(event, "mod+s")) {
    event.preventDefault();
  }
};

/**
 * What the window itself must be kept from while a page is edited: the
 * browser's "save page", a link that leaves, a closing tab. Returns how to
 * stop listening.
 */
const listenWhileEdited = (latest: RefObject<Guards>): (() => void) => {
  const follow = async (href: string) => {
    if (await latest.current.confirmLeave(parseRoute(href), "onward")) {
      globalThis.location.hash = href;
    }
  };
  const onClick = (event: MouseEvent) => {
    const href = hashLinkOf(event);
    const held =
      href !== null && latest.current.stays?.(parseRoute(href)) !== true;
    if (held) {
      event.preventDefault();
      void follow(href);
    }
  };
  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (latest.current.dirty) {
      event.preventDefault();
    }
  };
  globalThis.addEventListener("keydown", keepFromSavingPage);
  globalThis.addEventListener("click", onClick, true);
  globalThis.addEventListener("beforeunload", onBeforeUnload);
  return () => {
    globalThis.removeEventListener("keydown", keepFromSavingPage);
    globalThis.removeEventListener("click", onClick, true);
    globalThis.removeEventListener("beforeunload", onBeforeUnload);
  };
};

/**
 * Navigation behaviour of the edit page: every way out of the page
 * (links, the router's navigate / back / up, the browser's own Back, a
 * closing window of the desktop app) asks the page first. A closing tab
 * cannot wait for an answer: the browser asks before changes are lost.
 */
export const useEditGuards = (guards: Guards): void => {
  const latest = useRef(guards);
  useEffect(() => {
    latest.current = guards;
  });
  const { active = true } = guards;
  useEffect(() => {
    const remove = active
      ? guardNavigation(
          async (to, how) => await latest.current.confirmLeave(to, how)
        )
      : null;
    const stop = active ? listenWhileEdited(latest) : null;
    return () => {
      remove?.();
      stop?.();
    };
  }, [active]);
};

import { matchesShortcut } from "@ui-sdk/core";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { useEffect, useRef } from "react";

import { useTranslation } from "../i18n";
import { guardNavigation, parseRoute } from "../state/router";
import type { Route } from "../state/router";

interface Guards {
  /** `false` while the page is read: then nothing is guarded. */
  active?: boolean;
  dirty: boolean;
  onSave: () => void;
  onCancel: () => void;
  /**
   * Asked before the page is left with unsaved changes, with the place
   * that is next where it is known (not for Back or a closing window).
   */
  confirmLeave: (to: Route | null) => Promise<boolean>;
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

/**
 * Keyboard and navigation behaviour of the edit page: Cmd/Ctrl+S saves,
 * Escape cancels (an open popup or a field that uses Escape itself comes
 * first; ui-sdk's shortcuts see to that), and every way out of the page
 * (links, the router's navigate / back / up, closing the tab) asks before
 * unsaved changes are lost.
 */
export const useEditGuards = (guards: Guards): void => {
  const latest = useRef(guards);
  useEffect(() => {
    latest.current = guards;
  });
  const { active = true, dirty } = guards;
  const { t } = useTranslation();
  useShortcut(active ? "mod+s" : null, guards.onSave, {
    description: t("common:actions.save"),
  });
  useShortcut(active ? "escape" : null, guards.onCancel, {
    allowInInput: true,
    description: t("common:actions.cancel"),
  });
  useEffect(() => {
    const remove =
      active && dirty
        ? guardNavigation(async (to) => await latest.current.confirmLeave(to))
        : null;
    return () => {
      remove?.();
    };
  }, [active, dirty]);
  useEffect(() => {
    // Under a dialog the save shortcut rests; the browser's own "save page"
    // must not take its place. Runs after ui-sdk's listener on the document.
    const guarding = () => latest.current.active !== false;
    const onKeyDown = (event: KeyboardEvent) => {
      if (guarding() && matchesShortcut(event, "mod+s")) {
        event.preventDefault();
      }
    };
    const follow = async (href: string) => {
      if (await latest.current.confirmLeave(parseRoute(href))) {
        globalThis.location.hash = href;
      }
    };
    const onClick = (event: MouseEvent) => {
      const href = hashLinkOf(event);
      const held =
        href !== null &&
        guarding() &&
        latest.current.dirty &&
        latest.current.stays?.(parseRoute(href)) !== true;
      if (held) {
        event.preventDefault();
        void follow(href);
      }
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (guarding() && latest.current.dirty) {
        event.preventDefault();
      }
    };
    globalThis.addEventListener("keydown", onKeyDown);
    globalThis.addEventListener("click", onClick, true);
    globalThis.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      globalThis.removeEventListener("keydown", onKeyDown);
      globalThis.removeEventListener("click", onClick, true);
      globalThis.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);
};

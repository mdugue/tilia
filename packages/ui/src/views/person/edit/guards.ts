import { useEffect, useRef } from "react";

import { guardNavigation } from "../../../state/router";

interface Guards {
  dirty: boolean;
  onSave: () => void;
  onCancel: () => void;
  /** Asked before an in-app link leaves the page with unsaved changes. */
  confirmLeave: () => Promise<boolean>;
}

/** Anything Escape should close first; disclosures on the page do not count. */
const OPEN_POPUP =
  '[role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"], [role="combobox"][aria-expanded="true"]';

const hashLinkOf = (event: MouseEvent): string | null => {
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
 * Escape cancels (unless it closes a popup), and every way out of the page
 * (links, the router's navigate / back / up, closing the tab) asks before
 * unsaved changes are lost.
 */
export const useEditGuards = (guards: Guards): void => {
  const latest = useRef(guards);
  useEffect(() => {
    latest.current = guards;
  });
  const { dirty } = guards;
  useEffect(() => {
    const remove = dirty
      ? guardNavigation(async () => await latest.current.confirmLeave())
      : null;
    return () => {
      remove?.();
    };
  }, [dirty]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isSave =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s";
      if (isSave) {
        event.preventDefault();
        latest.current.onSave();
      } else if (
        event.key === "Escape" &&
        document.querySelector(OPEN_POPUP) === null
      ) {
        event.preventDefault();
        latest.current.onCancel();
      }
    };
    const follow = async (href: string) => {
      if (await latest.current.confirmLeave()) {
        globalThis.location.hash = href;
      }
    };
    const onClick = (event: MouseEvent) => {
      const href = hashLinkOf(event);
      if (href && latest.current.dirty) {
        event.preventDefault();
        void follow(href);
      }
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (latest.current.dirty) {
        event.preventDefault();
      }
    };
    globalThis.addEventListener("keydown", onKeyDown, true);
    globalThis.addEventListener("click", onClick, true);
    globalThis.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      globalThis.removeEventListener("keydown", onKeyDown, true);
      globalThis.removeEventListener("click", onClick, true);
      globalThis.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);
};

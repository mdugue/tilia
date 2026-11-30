import { useShortcut } from "@ui-sdk/react/shortcuts";
import { useEffect, useRef } from "react";

import { guardNavigation } from "../../../state/router";

interface Guards {
  dirty: boolean;
  onSave: () => void;
  onCancel: () => void;
  /** Asked before an in-app link leaves the page with unsaved changes. */
  confirmLeave: () => Promise<boolean>;
  /** Names of the two shortcuts, for the shortcut overview. */
  labels: { save: string; cancel: string };
}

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
  const { dirty, labels } = guards;
  useShortcut(
    "mod+s",
    () => {
      latest.current.onSave();
    },
    { description: labels.save }
  );
  useShortcut(
    "escape",
    () => {
      latest.current.onCancel();
    },
    { allowInInput: true, description: labels.cancel }
  );
  useEffect(() => {
    const remove = dirty
      ? guardNavigation(async () => await latest.current.confirmLeave())
      : null;
    return () => {
      remove?.();
    };
  }, [dirty]);
  useEffect(() => {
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
    globalThis.addEventListener("click", onClick, true);
    globalThis.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      globalThis.removeEventListener("click", onClick, true);
      globalThis.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);
};

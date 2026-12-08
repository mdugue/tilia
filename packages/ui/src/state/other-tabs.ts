import { toast } from "@ui-sdk/react/toast";
import { create } from "zustand";

import { i18n } from "../i18n";
import { run } from "../lib/run";
import { refresh, useApp } from "./app";

interface OtherTabsState {
  /** How many other tabs or windows have the open project open. */
  count: number;
  /** Counts up whenever one of them stored a change that this tab took in. */
  arrivals: number;
}

/** The other tabs on the open project, for the line in the sidebar. */
export const useOtherTabs = create<OtherTabsState>(() => ({
  arrivals: 0,
  count: 0,
}));

/**
 * Says it while a page is edited here: the draft now lies on top of what
 * the other tab stored, and the later Save wins where both changed a value.
 */
const announce = (): void => {
  toast.info(i18n.t("shell:otherTab.saved.title"), {
    description: i18n.t("shell:otherTab.saved.text"),
  });
};

/**
 * Follows the other tabs on the open project: shows what they store as
 * soon as it is stored (`OpenProject.changes`) and counts them
 * (`OpenProject.visitors`). Returns what ends it.
 */
export const watchOtherTabs = (): (() => void) => {
  let stopFollowing: (() => void) | undefined;
  // A burst of changes (a batch each) is taken in with one reload more,
  // not one reload each.
  let reloading = false;
  let again = false;
  const takeIn = async (): Promise<void> => {
    reloading = true;
    try {
      do {
        again = false;
        await refresh();
      } while (again);
      useOtherTabs.setState((state) => ({ arrivals: state.arrivals + 1 }));
    } finally {
      reloading = false;
    }
  };
  const follow = (): void => {
    stopFollowing?.();
    useOtherTabs.setState({ arrivals: 0, count: 0 });
    const { project } = useApp.getState();
    const unwatch = project?.changes?.(() => {
      if (reloading) {
        again = true;
        return;
      }
      if (useApp.getState().draft) {
        announce();
      }
      void run(takeIn);
    });
    const leave = project?.visitors?.((count) => {
      useOtherTabs.setState({ count });
    });
    stopFollowing = () => {
      unwatch?.();
      leave?.();
    };
  };
  const stop = useApp.subscribe((state, previous) => {
    if (state.project !== previous.project) {
      follow();
    }
  });
  follow();
  return () => {
    stop();
    stopFollowing?.();
  };
};

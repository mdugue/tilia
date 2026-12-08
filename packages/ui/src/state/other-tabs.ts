import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../i18n";
import { run } from "../lib/run";
import { refresh, useApp } from "./app";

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
 * Shows what another tab or window stored in the open project, as soon as
 * it is stored (`OpenProject.changes`). Returns what ends it.
 */
export const watchOtherTabs = (): (() => void) => {
  let unwatch: (() => void) | undefined;
  const follow = (): void => {
    unwatch?.();
    unwatch = useApp.getState().project?.changes?.(() => {
      if (useApp.getState().draft) {
        announce();
      }
      void run(refresh);
    });
  };
  const stop = useApp.subscribe((state, previous) => {
    if (state.project !== previous.project) {
      follow();
    }
  });
  follow();
  return () => {
    stop();
    unwatch?.();
  };
};

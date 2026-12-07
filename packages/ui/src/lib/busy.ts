import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../i18n";

/*
 * Work the user waits for without a place on the page that could show it:
 * opening or importing a project, or a file being put together. Once it takes long enough to be
 * noticed, a toast says what is under way, and goes when the work is over.
 */

/**
 * Below this, the work is over before a note could be read. A waiting
 * button shows its spinner after the same time (`--urahn-notice-after`).
 */
const NOTICE_AFTER_MS = 400;

export type BusyWork = "opening" | "importing" | "preparing";

let depth = 0;

/**
 * Runs `work` and says so while it lasts. Work inside other busy work (an
 * import opens the project it made) adds no second note.
 */
export const whileBusy = async <T>(
  kind: BusyWork,
  work: () => Promise<T>
): Promise<T> => {
  if (depth > 0) {
    return await work();
  }
  depth += 1;
  let id: string | undefined;
  const timer = setTimeout(() => {
    id = toast.loading(i18n.t(`common:busy.${kind}`));
  }, NOTICE_AFTER_MS);
  try {
    return await work();
  } finally {
    depth -= 1;
    clearTimeout(timer);
    if (id !== undefined) {
      toast.dismiss(id);
    }
  }
};

import { toast } from "@ui-sdk/react/toast";
import { DraftUnsupportedError } from "@urahn/core";

import { i18n } from "../i18n";
import { isDrafting, mutate } from "../state/app";
import { reportError } from "./error-reports";
import { knownProblemOf, problemText } from "./problem";

/**
 * Says that something the user asked for did not happen. A cause the app
 * knows gets its own words; anything else is not shown in its technical
 * text, which helps nobody, and goes to the console and into an error
 * report instead.
 */
export const reportFailure = (error: unknown): void => {
  const known = knownProblemOf(error);
  if (known) {
    const { text, title } = problemText(known);
    toast.error(title, { description: text });
    return;
  }
  console.error(error);
  reportError(error, "action");
  toast.error(i18n.t("errors.generic"));
};

/**
 * Runs a user-triggered async action and reports a failure as a toast
 * instead of an unhandled rejection. Resolves to `undefined` on failure.
 */
export const run = async <T>(
  action: () => Promise<T>,
  options: { success?: string } = {}
): Promise<T | undefined> => {
  try {
    const result = await action();
    // On an edit page nothing is stored yet, so nothing is reported as saved.
    if (options.success && !isDrafting()) {
      toast.success(options.success);
    }
    return result;
  } catch (error) {
    if (error instanceof DraftUnsupportedError) {
      // A write no edit page can hold; `storesNow` asks before it gets here.
      toast.error(i18n.t("registers:record.draftOnly"));
      return undefined;
    }
    reportFailure(error);
    return undefined;
  }
};

/** One user action that changes the tree: `mutate`, with failures reported. */
export const change = async <T>(
  build: Parameters<typeof mutate<T>>[0]
): Promise<T | undefined> => await run(async () => await mutate(build));

/**
 * Whether something that is stored at once (deleting a whole record) can
 * happen now. On an edit page it cannot, because the page holds a draft:
 * this says so and returns false, before anything is asked.
 */
export const storesNow = (): boolean => {
  if (!isDrafting()) {
    return true;
  }
  toast.error(i18n.t("registers:record.draftOnly"));
  return false;
};

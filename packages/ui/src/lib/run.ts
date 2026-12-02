import { DraftUnsupportedError } from "@tilia/core";
import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../i18n";
import { isDrafting, mutate } from "../state/app";

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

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
    toast.error(i18n.t("errors.generic"), { description: messageOf(error) });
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

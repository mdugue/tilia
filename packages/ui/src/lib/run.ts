import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../i18n";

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
    if (options.success) {
      toast.success(options.success);
    }
    return result;
  } catch (error) {
    toast.error(i18n.t("errors.generic"), { description: messageOf(error) });
    return undefined;
  }
};

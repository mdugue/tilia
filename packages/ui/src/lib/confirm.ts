import { confirm as confirmInPage } from "@ui-sdk/react/alert-dialog";
import type { ConfirmOptions } from "@ui-sdk/react/alert-dialog";

import { i18n } from "../i18n";
import { getNativeBridge } from "../shell/native-bridge";

/**
 * Asks before something consequential happens. A native shell answers with
 * a system dialog; in the browser ui-sdk draws the question.
 */
export const confirm = async (options: ConfirmOptions): Promise<boolean> => {
  const native = getNativeBridge().confirm;
  if (!native) {
    return await confirmInPage(options);
  }
  return await native({
    ...options,
    cancelLabel: options.cancelLabel ?? i18n.t("common:actions.cancel"),
  });
};

import { confirm as confirmInPage } from "@ui-sdk/react/alert-dialog";
import type { ConfirmOptions } from "@ui-sdk/react/alert-dialog";

import { i18n } from "../i18n";
import { getNativeBridge } from "../shell/native-bridge";

export interface Question extends ConfirmOptions {
  /**
   * Agreeing deletes or discards something. A system dialog then warns and
   * marks the button, and Return no longer agrees.
   */
  destructive?: boolean;
}

/**
 * Asks before something consequential happens. A native shell answers with
 * a system dialog; in the browser ui-sdk draws the question.
 */
export const confirm = async ({
  destructive = false,
  ...options
}: Question): Promise<boolean> => {
  const native = getNativeBridge().confirm;
  if (!native) {
    return await confirmInPage(options);
  }
  return await native({
    ...options,
    cancelLabel: options.cancelLabel ?? i18n.t("common:actions.cancel"),
    confirmLabel: options.confirmLabel ?? i18n.t("common:actions.confirm"),
    destructive,
  });
};

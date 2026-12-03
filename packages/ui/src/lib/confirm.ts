import { createConfirm } from "@ui-sdk/react/alert-dialog";
import type { ConfirmOptions } from "@ui-sdk/react/alert-dialog";

import { i18n } from "../i18n";
import { getNativeBridge } from "../shell/native-bridge";

export interface Question extends ConfirmOptions {
  /**
   * Agreeing deletes or discards something. A system dialog then warns and
   * marks the button, and Return no longer agrees. The button says "Delete"
   * unless `confirmLabel` says otherwise.
   */
  destructive?: boolean;
}

/** A question as the page draws it, see `shell/confirm-dialog.tsx`. */
export type AskedQuestion = Required<
  Pick<Question, "cancelLabel" | "confirmLabel" | "destructive">
> &
  Question;

/** Asks in the page; its dialog is mounted once, in the shell. */
export const askInPage = createConfirm<AskedQuestion>();

/**
 * Asks before something consequential happens. A native shell answers with
 * a system dialog; in the browser the shell's own dialog asks.
 */
export const confirm = async ({
  destructive = false,
  ...options
}: Question): Promise<boolean> => {
  // Filled in here for both paths, so no caller repeats the common labels.
  const question = {
    ...options,
    cancelLabel: options.cancelLabel ?? i18n.t("common:actions.cancel"),
    confirmLabel:
      options.confirmLabel ??
      i18n.t(destructive ? "common:actions.delete" : "common:actions.confirm"),
  };
  const native = getNativeBridge().confirm;
  return native
    ? await native({ ...question, destructive })
    : await askInPage({ ...question, destructive });
};

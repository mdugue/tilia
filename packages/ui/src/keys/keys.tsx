import { Fragment } from "react";

import { useTranslation } from "../i18n";
import type { CommandId } from "./catalog";
import { useKeyHint } from "./commands";

interface KeysProps {
  /** A command of the catalog; nothing is shown while none of its keys is live. */
  command: CommandId | undefined;
  className?: string;
}

/**
 * The keys of a command beside its name: `⌘K`, `Strg+K`, or `G` then `P`.
 * Hidden from assistive technology (the control says it through
 * `aria-keyshortcuts`) and on screens without a hovering pointer, where
 * nobody is holding a keyboard.
 */
export const Keys = ({ command, className = "" }: KeysProps) => {
  const { t } = useTranslation("shell");
  const { presses, sequence } = useKeyHint(command);
  if (presses.length === 0) {
    return null;
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center gap-1 pointer-coarse:hidden ${className}`}
      data-slot="keys"
    >
      {presses.map((press, index) => (
        <Fragment key={press}>
          {sequence && index > 0 ? (
            <span className="text-[0.6875rem] opacity-70">
              {t("keys.followedBy")}
            </span>
          ) : null}
          <kbd>{press}</kbd>
        </Fragment>
      ))}
    </span>
  );
};

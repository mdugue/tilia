import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import type { ComponentProps, ReactElement } from "react";

import type { CommandId } from "./catalog";
import { useKeyHint } from "./commands";
import { Keys } from "./keys";

interface KeyTipProps {
  /** Its keys in the catalog; without live keys the tip only names it. */
  command?: CommandId;
  /** What the control does, as the tooltip says it. */
  label: string;
  /** A control without words is named by its tooltip, keys or not. */
  iconOnly?: boolean;
  /**
   * The control shows its keys itself while Cmd/Ctrl is held (a row of the
   * sidebar), so it gets no badge at its corner.
   */
  inline?: boolean;
  /** Where the tip opens, when above would cover what sits there. */
  side?: ComponentProps<typeof TooltipContent>["side"];
  /**
   * The control. One without a `data-slot` of its own (a link) needs one,
   * or it takes the trigger's button look.
   */
  children: ReactElement;
}

/**
 * The tooltip of a control with keys: its name and its keys, as Figma,
 * Linear and GitHub show them. Every control with keys has one, so pointing
 * at it is enough to learn them; nothing shows them while nobody asks.
 */
export const KeyTip = ({
  command,
  label,
  iconOnly = false,
  inline = false,
  side,
  children,
}: KeyTipProps) => {
  const { aria, presses } = useKeyHint(command);
  if (presses.length === 0 && !iconOnly) {
    return children;
  }
  return (
    <Tooltip>
      <TooltipTrigger
        aria-keyshortcuts={aria}
        data-keys={
          inline || presses.length === 0 ? undefined : presses.join(" ")
        }
        render={children}
      />
      <TooltipContent className="flex items-center gap-2" side={side}>
        {label}
        {presses.length > 0 ? <Keys command={command} /> : null}
      </TooltipContent>
    </Tooltip>
  );
};

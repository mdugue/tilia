import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import type { ComponentProps, ReactElement } from "react";

import type { CommandId } from "./catalog";
import { useKeyHint, useKeyProps } from "./commands";
import { Keys } from "./keys";

interface KeyTipProps {
  /** Its keys in the catalog; without live keys the tip only names it. */
  command: CommandId | undefined;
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
  /** The control; it gets `aria-keyshortcuts` and the `data-keys` badge. */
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
  const { presses } = useKeyHint(command);
  const { "data-keys": badge, ...keyProps } = useKeyProps(command);
  if (presses.length === 0 && !iconOnly) {
    return children;
  }
  return (
    <Tooltip>
      <TooltipTrigger
        data-keys={inline ? undefined : badge}
        render={children}
        {...keyProps}
      />
      <TooltipContent className="flex items-center gap-2" side={side}>
        {label}
        <Keys command={command} />
      </TooltipContent>
    </Tooltip>
  );
};

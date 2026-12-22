import { Button } from "@ui-sdk/react/button";
import type { ComponentProps, ReactElement } from "react";

import type { CommandId } from "../keys/catalog";
import { KeyTip } from "../keys/key-tip";

type IconButtonProps = Omit<
  ComponentProps<typeof Button>,
  "aria-label" | "children" | "render" | "title"
> & {
  /** What a press does: read aloud, and shown when the button is pointed at. */
  label: string;
  /** Its entry in the key catalog, when it has keys: the tooltip shows them. */
  command?: CommandId;
  /** Where the tooltip opens, when above would cover what sits there. */
  side?: ComponentProps<typeof KeyTip>["side"];
  /** The icon, `aria-hidden`. */
  children: ReactElement;
};

/**
 * A button that is only an icon. An icon alone is a guess, so its name
 * shows in a tooltip; this is the one way to make such a button, and none
 * is left without. Quiet by default (`data-variant` for another look).
 */
export const IconButton = ({
  label,
  command,
  side,
  children,
  ...button
}: IconButtonProps) => (
  <KeyTip command={command} iconOnly label={label} side={side}>
    <Button data-variant="ghost" {...button} aria-label={label}>
      {children}
    </Button>
  </KeyTip>
);

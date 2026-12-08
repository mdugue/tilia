import { Button } from "@ui-sdk/react/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import type { ComponentProps } from "react";

import type { CommandId } from "./catalog";
import { useCommand, useKeyHint } from "./commands";
import { Keys } from "./keys";

type CommandButtonProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  command: CommandId;
  /** What the button and its keys do. */
  run: () => void;
  /** The action's name, for the tooltip, the palette and the overview. */
  label: string;
  /** Checked at each press of the keys. */
  when?: () => boolean;
};

/**
 * A button with keys of the catalog: it binds them, names them in its
 * tooltip and in `aria-keyshortcuts`, and the palette offers it.
 */
export const CommandButton = ({
  command,
  run,
  label,
  when,
  ...button
}: CommandButtonProps) => {
  useCommand(command, run, { label, when });
  const { aria, presses } = useKeyHint(command);
  const trigger = (
    <Button
      {...button}
      aria-keyshortcuts={aria}
      onClick={() => {
        run();
      }}
    />
  );
  if (presses.length === 0) {
    return trigger;
  }
  return (
    <Tooltip>
      <TooltipTrigger render={trigger} />
      <TooltipContent className="flex items-center gap-2">
        {label}
        <Keys command={command} />
      </TooltipContent>
    </Tooltip>
  );
};

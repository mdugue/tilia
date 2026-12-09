import { Button } from "@ui-sdk/react/button";
import type { ComponentProps } from "react";

import type { CommandId } from "./catalog";
import { useCommand } from "./commands";
import { KeyTip } from "./key-tip";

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
  return (
    <KeyTip command={command} label={label}>
      <Button
        {...button}
        onClick={() => {
          run();
        }}
      />
    </KeyTip>
  );
};

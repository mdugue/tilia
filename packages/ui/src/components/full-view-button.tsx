import { ExpandIcon, ShrinkIcon } from "lucide-react";

import { useTranslation } from "../i18n";
import { useCommand } from "../keys/commands";
import { toggleFullView, useFullView } from "../state/full-view";
import type { MenuAction } from "./context-menu";
import { IconButton } from "./icon-button";

/**
 * "Vollbild" and the way out of it, for a page whose picture can have the
 * screen alone (`fullViewPlace`): the `F` key and the entry for a toolbar or
 * a menu; `null` anywhere else.
 */
export const useFullViewAction = (): MenuAction | null => {
  const { t } = useTranslation("common");
  const on = useFullView((state) => state.on);
  const offered = useFullView((state) => state.place !== null);
  const label = on ? t("canvas.leaveFullView") : t("canvas.fullView");
  const icon = on ? ShrinkIcon : ExpandIcon;
  useCommand("tree.full", toggleFullView, { enabled: offered, icon });
  return offered
    ? {
        command: "tree.full",
        icon,
        id: "full-view",
        label,
        run: toggleFullView,
      }
    : null;
};

/** The same as a button of its own, for a picture that is no `Canvas`. */
export const FullViewButton = () => {
  const action = useFullViewAction();
  if (!action) {
    return null;
  }
  const { command, icon: Icon, label, run } = action;
  return (
    <div data-slot="full-view-tool">
      <IconButton command={command} label={label} onClick={run}>
        {Icon ? <Icon aria-hidden="true" /> : <span />}
      </IconButton>
    </div>
  );
};

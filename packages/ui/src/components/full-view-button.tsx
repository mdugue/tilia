import { ExpandIcon, ShrinkIcon } from "lucide-react";
import { useEffect } from "react";

import { useTranslation } from "../i18n";
import { useCommand } from "../keys/commands";
import { leaveFullView, toggleFullView, useFullView } from "../state/full-view";
import type { MenuAction } from "./context-menu";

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

/**
 * For a page whose picture can turn into something else (a film, a file that
 * is missing): without a picture nothing leads out of the full view, so it
 * ends.
 */
export const useFullViewNeeds = (picture: boolean): void => {
  useEffect(() => {
    if (!picture) {
      leaveFullView();
    }
  }, [picture]);
};

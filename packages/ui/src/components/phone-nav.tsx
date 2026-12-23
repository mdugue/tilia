import { DrawerTrigger } from "@ui-sdk/react/drawer";
import { PanelLeftIcon, SearchIcon } from "lucide-react";

import { useTranslation } from "../i18n";
import { sidebarDrawer } from "../shell/sidebar-layout";
import { openPalette } from "../state/ui";
import { IconButton } from "./icon-button";

/*
 * A phone has one bar at the top: the page's own header. Where a page is
 * reached from the navigation (not from another page, which leaves a back
 * arrow there), the header begins with the way to the navigation and a
 * page without a control of its own beside the title offers the search.
 * On a larger screen the sidebar and its search stand beside the page, in
 * the frame of `DesktopChrome` (`data-app-frame`). The buttons go by that
 * frame and not by the width, which can change while a page is edited.
 */

export const PhoneMenuButton = () => {
  const { t } = useTranslation("shell");
  return (
    <DrawerTrigger
      aria-label={t("sidebar.open")}
      className="in-data-app-frame:hidden"
      controller={sidebarDrawer}
      data-variant="ghost"
    >
      <PanelLeftIcon aria-hidden="true" />
    </DrawerTrigger>
  );
};

export const PhoneSearchButton = () => {
  const { t } = useTranslation("shell");
  return (
    <IconButton
      label={t("palette.title")}
      className="in-data-app-frame:hidden"
      onClick={() => {
        openPalette();
      }}
    >
      <SearchIcon aria-hidden="true" />
    </IconButton>
  );
};

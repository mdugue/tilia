import { Button } from "@ui-sdk/react/button";
import { DrawerTrigger } from "@ui-sdk/react/drawer";
import { PanelLeftIcon, SearchIcon } from "lucide-react";

import { useTranslation } from "../i18n";
import { sidebarDrawer } from "../shell/sidebar-layout";
import { openPalette } from "../state/ui";

/*
 * A phone has one bar at the top: the page's own header. Where a page is
 * reached from the navigation (not from another page, which leaves a back
 * arrow there), the header begins with the way to the navigation and a
 * page without a control of its own beside the title offers the search.
 * On a larger screen the sidebar and its search stand beside the page.
 */

export const PhoneMenuButton = () => {
  const { t } = useTranslation("shell");
  return (
    <DrawerTrigger
      aria-label={t("sidebar.open")}
      className="md:hidden"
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
    <Button
      aria-label={t("palette.title")}
      className="md:hidden"
      data-variant="ghost"
      onClick={() => {
        openPalette();
      }}
    >
      <SearchIcon aria-hidden="true" />
    </Button>
  );
};

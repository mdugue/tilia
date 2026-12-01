import { createDrawerController } from "@ui-sdk/react/drawer";
import { createResizableController } from "@ui-sdk/react/resizable";

import { MOBILE_QUERY } from "../lib/use-media-query";

/** The id of the navigation panel inside the project shell's split. */
export const SIDEBAR_PANEL = "tilia-sidebar";

/**
 * One controller for the project shell's split, so the menu bar, the
 * shortcut and the button in the page can all hide and show the sidebar.
 */
export const sidebarLayout = createResizableController();

/** On a phone the same sidebar comes in from the side, over the page. */
export const sidebarDrawer = createDrawerController();

/**
 * Hides the sidebar, or brings it back at the width it had. On a phone it
 * opens and closes the sheet instead.
 */
export const toggleSidebar = (): void => {
  if (globalThis.matchMedia(MOBILE_QUERY).matches) {
    sidebarDrawer.toggle();
    return;
  }
  if (sidebarLayout.isCollapsed(SIDEBAR_PANEL)) {
    sidebarLayout.expand(SIDEBAR_PANEL);
  } else {
    sidebarLayout.collapse(SIDEBAR_PANEL);
  }
};

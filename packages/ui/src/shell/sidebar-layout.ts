import { createDrawerController } from "@ui-sdk/react/drawer";
import { createResizableController } from "@ui-sdk/react/resizable";

import { MOBILE_QUERY } from "../lib/use-media-query";
import { useUi } from "../state/ui";

/** The id of the navigation panel inside the project shell's split. */
export const SIDEBAR_PANEL = "tilia-sidebar";

/**
 * One controller for the project shell's split, so the menu bar, the
 * shortcut and the button in the page can all hide and show the sidebar.
 */
export const sidebarLayout = createResizableController();

/** The sheet that carries the sidebar on a phone (`MobileChrome`). */
export const sidebarDrawer = createDrawerController();

// Whatever opens an app-wide dialog from the sheet leaves the sheet behind.
useUi.subscribe((state, previous) => {
  const opened =
    (state.paletteOpen && !previous.paletteOpen) ||
    (state.transferOpen && !previous.transferOpen) ||
    (state.welcomeOpen && !previous.welcomeOpen);
  if (opened) {
    sidebarDrawer.close();
  }
});

/** Hides the sidebar or brings it back; on a phone, closes or opens the sheet. */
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

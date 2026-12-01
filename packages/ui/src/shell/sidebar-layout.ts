import { createResizableController } from "@ui-sdk/react/resizable";

/** The id of the navigation panel inside the project shell's split. */
export const SIDEBAR_PANEL = "tilia-sidebar";

/**
 * One controller for the project shell's split, so the menu bar, the
 * shortcut and the button in the page can all hide and show the sidebar.
 */
export const sidebarLayout = createResizableController();

/** Hides the sidebar, or brings it back at the width it had. */
export const toggleSidebar = (): void => {
  if (sidebarLayout.isCollapsed(SIDEBAR_PANEL)) {
    sidebarLayout.expand(SIDEBAR_PANEL);
  } else {
    sidebarLayout.collapse(SIDEBAR_PANEL);
  }
};

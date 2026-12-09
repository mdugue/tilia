import { createDrawerController } from "@ui-sdk/react/drawer";
import { createResizableController } from "@ui-sdk/react/resizable";

import { MOBILE_QUERY } from "../lib/use-media-query";
import { useUi } from "../state/ui";

/** The id of the navigation panel inside the project shell's split. */
export const SIDEBAR_PANEL = "urahn-sidebar";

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
    (state.exportOpen && !previous.exportOpen) ||
    (state.welcomeOpen && !previous.welcomeOpen);
  if (opened) {
    sidebarDrawer.close();
  }
});

/**
 * How wide the sidebar's content stays while the sidebar slides open or
 * closed, in pixels, or `null` when the layout changes without sliding (a
 * drag follows the pointer, a window that changes size follows the window).
 * The content keeps its width, so it is uncovered or cut off and never
 * squeezed on the way.
 */
export const slideWidth = (
  reason: string,
  layout: readonly number[],
  frameWidth: number,
  shownWidth: number
): number | null => {
  if (reason !== "collapse" && reason !== "imperative") {
    return null;
  }
  const [percent = 0] = layout;
  return Math.max(shownWidth, (percent / 100) * frameWidth);
};

/** As long as a record travels (`--vt-travel`, styles.css). */
const SLIDE_MS = 300;
const SLIDE_EASING = "cubic-bezier(0.2, 0, 0, 1)";

/**
 * Slides the panels of a split from the widths they have now to the ones
 * the layout gives them, and resolves once they are there. A script
 * animation rather than a transition of `flex-basis`: WebKit does not
 * start one when only the size variable of a panel changes. Nothing moves
 * for someone who asked for less motion.
 */
export const slidePanels = async (
  panels: readonly HTMLElement[],
  layout: readonly number[],
  width: number
): Promise<void> => {
  if (globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  const from = panels.map((panel) => panel.getBoundingClientRect().width);
  const fixed = { flexGrow: 0, flexShrink: 0 };
  const arrivals: Promise<Animation>[] = [];
  for (const [index, panel] of panels.entries()) {
    // A slide that starts before the last has ended takes over from it.
    for (const running of panel.getAnimations()) {
      running.cancel();
    }
    const to = ((layout[index] ?? 0) / 100) * width;
    const animation = panel.animate(
      [
        { ...fixed, flexBasis: `${from[index] ?? 0}px` },
        { ...fixed, flexBasis: `${to}px` },
      ],
      { duration: SLIDE_MS, easing: SLIDE_EASING }
    );
    arrivals.push(animation.finished);
  }
  // A slide that another one takes over ends there, without an error.
  await Promise.allSettled(arrivals);
};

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

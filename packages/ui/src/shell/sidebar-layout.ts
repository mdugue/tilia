import { createDrawerController } from "@ui-sdk/react/drawer";
import { createResizableController } from "@ui-sdk/react/resizable";

import { prefersReducedMotion } from "../components/canvas/canvas";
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
 * The changes that hide or show the sidebar at once; a drag or a window
 * that changes size moves it along without sliding.
 */
const SLIDING_REASONS = new Set(["collapse", "imperative"]);
let slides = 0;

const MS = /ms$/u;

/** The pace of a travelling record (`--vt-travel`, styles.css). */
const travel = (): KeyframeAnimationOptions => {
  const root = getComputedStyle(document.documentElement);
  return {
    duration:
      Number(root.getPropertyValue("--vt-travel").trim().replace(MS, "")) || 0,
    easing: root.getPropertyValue("--vt-ease-travel").trim() || "ease-out",
  };
};

/**
 * Slides the sidebar of the project shell's split (`frame`) open or closed
 * when its layout changes for that reason. A script animation rather than a
 * transition of `flex-basis`: WebKit starts none when only a panel's size
 * variable changes. Meanwhile (data-sliding) the sidebar's content keeps
 * its width, so the edge uncovers it or cuts it off and nothing in it
 * wraps anew. Nothing moves for someone who asked for less motion.
 */
export const slideSidebar = async (
  frame: HTMLElement,
  layout: readonly number[],
  reason: string
): Promise<void> => {
  const sidebar = frame.querySelector<HTMLElement>('[data-slot="app-sidebar"]');
  if (!(SLIDING_REASONS.has(reason) && sidebar) || prefersReducedMotion()) {
    return;
  }
  const panels = [
    ...frame.querySelectorAll<HTMLElement>(
      ':scope > [data-slot="resizable-panel"]'
    ),
  ];
  // Everything is measured before anything is written or cancelled.
  const frameWidth = frame.offsetWidth;
  const to = layout.map((percent) => (percent / 100) * frameWidth);
  const from = panels.map((panel) => panel.getBoundingClientRect().width);
  const contentWidth = Math.max(sidebar.offsetWidth, to[0] ?? 0);
  const timing = travel();
  slides += 1;
  const slide = slides;
  sidebar.style.width = `${contentWidth}px`;
  frame.dataset.sliding = "";
  const fixed = { flexGrow: 0, flexShrink: 0 };
  const arrivals: Promise<Animation>[] = [];
  for (const [index, panel] of panels.entries()) {
    // A slide that starts before the last has ended takes over from it.
    for (const running of panel.getAnimations()) {
      running.cancel();
    }
    const animation = panel.animate(
      [
        { ...fixed, flexBasis: `${from[index] ?? 0}px` },
        { ...fixed, flexBasis: `${to[index] ?? 0}px` },
      ],
      timing
    );
    arrivals.push(animation.finished);
  }
  // A slide that another one takes over ends there, without an error.
  await Promise.allSettled(arrivals);
  if (slide === slides) {
    sidebar.style.removeProperty("width");
    delete frame.dataset.sliding;
  }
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

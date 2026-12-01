import type { Platform } from "./platform";

/**
 * Whether page changes may animate with view transitions on this system.
 *
 * The system webview on macOS and Linux is WebKit. There the sidebar and the
 * page background flash while a view transition runs (WebKit bugs 297845 and
 * 302256), which shows most in the see-through macOS window. Windows uses
 * WebView2, which is Chromium, and keeps the transitions.
 */
export const supportsViewTransitions = (platform: Platform): boolean =>
  platform === "windows";

/**
 * Takes the view transition API away from the page. React then commits a page
 * change at once, and the stylesheet lets the new page fade in by itself
 * (`data-motion="plain"`). Must run before the first render.
 */
export const disableViewTransitions = (prototype: object): void => {
  Reflect.deleteProperty(prototype, "startViewTransition");
};

import { getCurrentWindow } from "@tauri-apps/api/window";
import { openUrl } from "@tauri-apps/plugin-opener";

import { externalUrl, isWindowDragTarget, wantsTextContextMenu } from "./drag";

const isMac = (): boolean => /Mac/u.test(navigator.userAgent);

const asElement = (target: EventTarget | null): Element | null =>
  target instanceof Element ? target : null;

const trackFullscreen = async (): Promise<void> => {
  const appWindow = getCurrentWindow();
  const apply = async (): Promise<void> => {
    const fullscreen = await appWindow.isFullscreen();
    document.documentElement.toggleAttribute("data-fullscreen", fullscreen);
  };
  await apply();
  await appWindow.onResized(() => {
    void apply();
  });
};

const DOUBLE_CLICK = 2;

/** Marked regions behave like a title bar: drag to move, double-click to zoom. */
const installWindowDragging = (): void => {
  document.addEventListener("mousedown", (event) => {
    if (event.button !== 0 || !isWindowDragTarget(asElement(event.target))) {
      return;
    }
    const appWindow = getCurrentWindow();
    if (event.detail === DOUBLE_CLICK) {
      void appWindow.toggleMaximize();
    } else {
      void appWindow.startDragging();
    }
  });
};

/** No "Reload / Inspect Element" menu; text fields keep copy and paste. */
const installContextMenu = (): void => {
  document.addEventListener("contextmenu", (event) => {
    const selection = globalThis.getSelection()?.toString() ?? "";
    if (!wantsTextContextMenu(asElement(event.target), selection)) {
      event.preventDefault();
    }
  });
};

/** Web links open in the system browser instead of replacing the app. */
const installExternalLinks = (): void => {
  document.addEventListener("click", (event) => {
    const anchor = asElement(event.target)?.closest("a");
    const url = externalUrl(
      anchor?.getAttribute("href") ?? null,
      globalThis.location.origin
    );
    if (url) {
      event.preventDefault();
      void openUrl(url);
    }
  });
};

/** A file dropped next to a drop zone must not navigate the webview away. */
const installDropGuard = (): void => {
  for (const type of ["dragover", "drop"] as const) {
    globalThis.addEventListener(type, (event) => {
      event.preventDefault();
    });
  }
};

/**
 * Makes the webview behave like a native window: tells the UI which chrome
 * it runs in (through attributes on `<html>`) and wires up dragging, the
 * context menu, external links and file drops.
 */
export const installWindowChrome = (): void => {
  const root = document.documentElement;
  root.dataset.shell = "desktop";
  if (isMac()) {
    root.dataset.platform = "macos";
    root.dataset.chrome = "macos-overlay";
    void trackFullscreen();
  }
  installWindowDragging();
  installContextMenu();
  installExternalLinks();
  installDropGuard();
};

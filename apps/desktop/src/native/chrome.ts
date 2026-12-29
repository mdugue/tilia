import { getCurrentWindow } from "@tauri-apps/api/window";
import { openUrl } from "@tauri-apps/plugin-opener";
import { screenTakenBack } from "@urahn/ui";

import { externalUrl, isWindowDragTarget, wantsTextContextMenu } from "./drag";
import { hostPlatform } from "./platform";
import { syncSystemLook } from "./system-look";

const asElement = (target: EventTarget | null): Element | null =>
  target instanceof Element ? target : null;

const trackFullscreen = async (): Promise<void> => {
  const appWindow = getCurrentWindow();
  const apply = async (): Promise<void> => {
    const fullscreen = await appWindow.isFullscreen();
    const root = document.documentElement;
    if (!fullscreen && Object.hasOwn(root.dataset, "fullscreen")) {
      // The system gave the screen back: the picture's full view ends too.
      screenTakenBack();
    }
    root.toggleAttribute("data-fullscreen", fullscreen);
  };
  await apply();
  await appWindow.onResized(() => {
    void apply();
  });
};

const markFocus = (focused: boolean): void => {
  document.documentElement.toggleAttribute("data-window-inactive", !focused);
};

/** A window in the background gives up its colour, as system windows do. */
const trackFocus = async (): Promise<void> => {
  const appWindow = getCurrentWindow();
  markFocus(await appWindow.isFocused());
  await appWindow.onFocusChanged(({ payload }) => {
    markFocus(payload);
    if (payload) {
      // System settings can only have changed while the user was elsewhere.
      void syncSystemLook();
    }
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

export const toggleFullscreen = async (): Promise<void> => {
  const appWindow = getCurrentWindow();
  await appWindow.setFullscreen(!(await appWindow.isFullscreen()));
};

/** A system that animates the change is done with it after this long at most. */
const CHANGE_STEPS = 20;
const CHANGE_STEP_MS = 100;

/** For the full view of a picture; `true` when the window changed for it. */
export const fillScreen = async (full: boolean): Promise<boolean> => {
  const appWindow = getCurrentWindow();
  if ((await appWindow.isFullscreen()) === full) {
    return false;
  }
  await appWindow.setFullscreen(full);
  // The next change is asked for once this one has happened.
  for (let step = 0; step < CHANGE_STEPS; step += 1) {
    // oxlint-disable-next-line no-await-in-loop -- asked again until it is so
    if ((await appWindow.isFullscreen()) === full) {
      break;
    }
    // oxlint-disable-next-line no-await-in-loop, promise/avoid-new -- as above; a pause has no other form
    await new Promise((resolve) => {
      setTimeout(resolve, CHANGE_STEP_MS);
    });
  }
  return true;
};

/** F11 toggles fullscreen on Windows, where no menu bar holds the shortcut. */
const installFullscreenShortcut = (): void => {
  document.addEventListener("keydown", (event) => {
    if (
      event.key !== "F11" ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    event.preventDefault();
    void toggleFullscreen();
  });
};

/**
 * Makes the webview behave like a native window: tells the UI which system
 * and chrome it runs in (through attributes on `<html>`) and wires up
 * dragging, the context menu, external links and file drops.
 */
export const installWindowChrome = (): void => {
  const root = document.documentElement;
  const platform = hostPlatform();
  root.dataset.shell = "desktop";
  root.dataset.platform = platform;
  if (platform === "macos") {
    root.dataset.chrome = "macos-overlay";
  } else if (platform === "windows") {
    root.dataset.chrome = "windows-overlay";
    installFullscreenShortcut();
  }
  void trackFullscreen();
  void trackFocus();
  void syncSystemLook();
  installWindowDragging();
  installContextMenu();
  installExternalLinks();
  installDropGuard();
};

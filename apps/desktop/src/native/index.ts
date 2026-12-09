import { getCurrentWindow } from "@tauri-apps/api/window";
import { canLeavePage, getShellState, subscribeShell } from "@urahn/ui";

import { guardWindowClose } from "./activity";
import { installNativeBridge } from "./bridge";
import { installWindowChrome } from "./chrome";
import { syncMenu, withoutUpdates } from "./menu";
import { checkForUpdateAfterStart, isStoreApp } from "./update";

let lastTheme = "";
let lastTitle = "";

/** Title bar, alerts and the window material follow the chosen appearance. */
const syncWindow = (): void => {
  const { theme, projectName } = getShellState();
  const appWindow = getCurrentWindow();
  if (theme !== lastTheme) {
    lastTheme = theme;
    void appWindow.setTheme(theme === "system" ? null : theme);
  }
  const title = projectName || "Urahn";
  if (title !== lastTitle) {
    lastTitle = title;
    void appWindow.setTitle(title);
  }
};

const sync = (): void => {
  syncMenu();
  syncWindow();
};

const leaveUpdatesToTheStore = async (): Promise<void> => {
  if (await isStoreApp()) {
    withoutUpdates();
  }
};

/**
 * Everything that makes the webview feel like a native app: window chrome,
 * menu bar with shortcuts, appearance and title, and a look for a newer version. Call once after rendering.
 */
export const installNativeShell = (): void => {
  installNativeBridge();
  installWindowChrome();
  void guardWindowClose(canLeavePage);
  subscribeShell(sync);
  sync();
  void leaveUpdatesToTheStore();
  checkForUpdateAfterStart();
};

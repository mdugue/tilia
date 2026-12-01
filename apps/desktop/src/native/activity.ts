import { invoke } from "@tauri-apps/api/core";
import {
  getCurrentWindow,
  ProgressBarStatus,
  UserAttentionType,
} from "@tauri-apps/api/window";
import type { ProgressBarState } from "@tauri-apps/api/window";
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";
import type { NativeNotice } from "@tilia/ui";

const PERCENT = 100;

/** The Dock or taskbar bar for a fraction, an unknown end, or no work. */
export const progressState = (
  fraction: number | null | "none"
): ProgressBarState => {
  if (fraction === "none") {
    return { status: ProgressBarStatus.None };
  }
  if (fraction === null) {
    return { status: ProgressBarStatus.Indeterminate };
  }
  return {
    progress: Math.round(fraction * PERCENT),
    status: ProgressBarStatus.Normal,
  };
};

let lastPercent: number | undefined;
let lastStatus: ProgressBarStatus | undefined;

export const showProgress = (fraction: number | null | "none"): void => {
  const state = progressState(fraction);
  // A conversion reports many times a second; the icon needs whole percents.
  if (state.status === lastStatus && state.progress === lastPercent) {
    return;
  }
  lastStatus = state.status;
  lastPercent = state.progress;
  void getCurrentWindow().setProgressBar(state);
};

const mayNotify = async (): Promise<boolean> =>
  (await isPermissionGranted()) || (await requestPermission()) === "granted";

/**
 * Says that long work is over, but only to a user who went elsewhere: the
 * app asks for attention (Dock bounce, taskbar flash) and, where allowed,
 * sends a system notification.
 */
export const notifyWhenAway = async (notice: NativeNotice): Promise<void> => {
  const appWindow = getCurrentWindow();
  if (await appWindow.isFocused()) {
    return;
  }
  await appWindow.requestUserAttention(UserAttentionType.Informational);
  if (await mayNotify()) {
    sendNotification({ body: notice.body, title: notice.title });
  }
};

/**
 * Quitting is a way out of a page with unsaved changes too. The system's
 * own Quit item ends the app without asking, so the menu uses this.
 */
export const quitWhenAllowed = async (
  canLeave: () => Promise<boolean>
): Promise<void> => {
  if (await canLeave().catch(() => true)) {
    await invoke("app_quit");
  }
};

/**
 * Closing the window is a way out of a page with unsaved changes like any
 * other: the page asks first, in a system dialog.
 */
export const guardWindowClose = async (
  canLeave: () => Promise<boolean>
): Promise<void> => {
  await getCurrentWindow().onCloseRequested(async (event) => {
    // A question that cannot be asked must not leave a window that cannot
    // be closed: then it closes.
    const mayClose = await canLeave().catch(() => true);
    if (!mayClose) {
      event.preventDefault();
    }
  });
};

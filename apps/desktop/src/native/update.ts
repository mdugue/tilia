import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";
import { message } from "@tauri-apps/plugin-dialog";
import { check } from "@tauri-apps/plugin-updater";
import type { DownloadEvent, Update } from "@tauri-apps/plugin-updater";
import { canLeavePage, shellText } from "@urahn/ui";

import { showProgress } from "./activity";
import { askSystem } from "./bridge";
import { hostPlatform } from "./platform";

/*
 * Updates (docs/RELEASING.md). The app looks for a newer version once after
 * it started and whenever the menu asks. A found version is offered in a
 * system dialog; agreed to, it is loaded, checked against the key in
 * tauri.conf.json, put in the app's place, and the app starts anew.
 */

/** The start comes first: the window is up before the network is asked. */
const START_DELAY_MS = 5000;

/**
 * `quiet` is the look after the start, which says nothing unless there is a
 * new version; `asked` is the menu entry, which always answers.
 */
export type UpdateCheck = "quiet" | "asked";

/**
 * Follows a download: the part that has arrived, 0..1, or `null` while the
 * server has not said how much there is.
 */
export const downloadProgress = (): ((
  event: DownloadEvent
) => number | null) => {
  let total: number | undefined;
  let loaded = 0;
  return (event) => {
    if (event.event === "Started") {
      total = event.data.contentLength;
      return total ? 0 : null;
    }
    if (event.event === "Progress") {
      loaded += event.data.chunkLength;
    }
    if (event.event === "Finished") {
      return 1;
    }
    return total ? Math.min(loaded / total, 1) : null;
  };
};

let packaged: Promise<boolean> | undefined;

/**
 * Whether the Microsoft Store installed the app (`packaged.rs`): it updates
 * the app itself, so the app neither looks nor offers to.
 */
export const isStoreApp = async (): Promise<boolean> => {
  packaged ??= invoke<boolean>("app_packaged").catch(() => false);
  return await packaged;
};

/** Only the builds that are published can replace themselves. */
const canUpdate = async (): Promise<boolean> =>
  import.meta.env.PROD && hostPlatform() !== "linux" && !(await isStoreApp());

const tell = async (title: string, text: string): Promise<void> => {
  await message(text, { buttons: { ok: shellText("updateOk") }, title });
};

const offer = async (update: Update): Promise<boolean> =>
  await askSystem({
    cancelLabel: shellText("updateLater"),
    confirmLabel: shellText("updateNow"),
    description: shellText("updateAvailableText", {
      current: update.currentVersion,
    }),
    destructive: false,
    title: shellText("updateAvailable", { version: update.version }),
  });

/**
 * Loads the update while the user works on, then lets a page that is
 * edited store what it holds, like Quit does. Installing ends the app on Windows by itself (the
 * installer starts it again); elsewhere the shell restarts it.
 */
const install = async (update: Update): Promise<void> => {
  const progress = downloadProgress();
  showProgress(null);
  try {
    await update.download((event) => {
      showProgress(progress(event));
    });
  } finally {
    showProgress("none");
  }
  if (!(await canLeavePage().catch(() => true))) {
    await update.close();
    return;
  }
  await update.install();
  await invoke("app_restart");
};

let running = false;

const look = async (mode: UpdateCheck): Promise<void> => {
  let update: Update | null;
  try {
    update = await check();
  } catch {
    // Offline, or the releases cannot be reached: only worth a word to
    // someone who asked.
    if (mode === "asked") {
      await tell(shellText("updateUnknown"), shellText("updateUnknownText"));
    }
    return;
  }
  if (update === null) {
    if (mode === "asked") {
      await tell(
        shellText("updateNone"),
        shellText("updateNoneText", { current: await getVersion() })
      );
    }
    return;
  }
  if (!(await offer(update))) {
    await update.close();
    return;
  }
  try {
    await install(update);
  } catch {
    await tell(shellText("updateFailed"), shellText("updateFailedText"));
  }
};

/** Looks for a newer version; a second call while one runs does nothing. */
export const checkForUpdate = async (mode: UpdateCheck): Promise<void> => {
  if (running) {
    return;
  }
  running = true;
  try {
    if (await canUpdate()) {
      await look(mode);
    }
  } finally {
    running = false;
  }
};

/** Looks once, shortly after the app has started. */
export const checkForUpdateAfterStart = (): void => {
  setTimeout(() => {
    void checkForUpdate("quiet");
  }, START_DELAY_MS);
};

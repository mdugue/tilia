import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { openFromSystem } from "@urahn/ui";
import type { SystemItem } from "@urahn/ui";

/** The event the shell sends when the system hands it more files. */
export const OPENED_EVENT = "opened-paths";

/**
 * Opens what the system handed the app, one after the other: those that
 * started it, and those that arrive while it runs. The shell keeps them
 * until they are taken (`opened.rs`), so none is lost before the page
 * listens.
 */
export const installOpenedFiles = (
  toItem: (path: string) => Promise<SystemItem | null>
): void => {
  let queue = Promise.resolve();
  const takeAll = async (): Promise<void> => {
    const paths = await invoke<string[]>("opened_take");
    for (const path of paths) {
      await openFromSystem(async () => await toItem(path));
    }
  };
  const drain = (): void => {
    queue = queue.then(takeAll).catch(() => {
      // Nothing to take, or the shell did not answer: the next event tries.
    });
  };
  void listen(OPENED_EVENT, drain);
  drain();
};

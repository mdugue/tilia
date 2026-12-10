import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { openFromSystem, whenStarted } from "@urahn/ui";
import type { SystemItem } from "@urahn/ui";

/** What the shell hands over (`opened.rs`). */
export interface OpenedPath {
  path: string;
  /** A project folder; otherwise a file to import. */
  folder: boolean;
}

/** The event the shell sends when the system hands it more files. */
export const OPENED_EVENT = "opened-paths";

/**
 * Opens what the system handed the app, one after the other: those that
 * started it, and those that arrive while it runs. The shell keeps them
 * until they are taken (`opened.rs`), so none is lost before the page
 * listens.
 */
export const installOpenedFiles = (
  toItem: (opened: OpenedPath) => Promise<SystemItem>
): void => {
  let queue = Promise.resolve();
  const takeAll = async (): Promise<void> => {
    // Taken only once the app stands: until then the shell keeps them, also
    // when the start fails and is tried again.
    await whenStarted();
    const paths = await invoke<OpenedPath[]>("opened_take");
    for (const opened of paths) {
      await openFromSystem(async () => await toItem(opened));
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

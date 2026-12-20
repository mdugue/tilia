/*
 * After a new version is published, the service worker takes the new files
 * and clears the old ones. A tab that still runs the old version then fails
 * to load a part it has not loaded yet (a page, a section, the map), and
 * the crash page shows. Vite reports such a failure as `vite:preloadError`:
 * the tab is loaded anew instead, so it runs the new version.
 *
 * The failure is not held back: if the reload does not happen (the browser
 * asks first on an edit page with changes, and the user stays), the crash page
 * shows as before. Each version loads itself anew once at most, so a part
 * missing from a release itself goes on to the crash page instead of
 * reloading forever.
 */
import { reloadAfterUpdate } from "@urahn/ui";
import { SESSION_KEYS } from "@urahn/ui/storage-keys";

/** Whether a part that failed to load is reason to load the tab anew. */
export const reloadsForMissingPart = (
  reloadedFrom: string | null,
  release: string
): boolean => reloadedFrom !== release;

export const reloadWhenPartsAreMissing = (release: string): void => {
  globalThis.addEventListener("vite:preloadError", () => {
    const reloadedFrom = sessionStorage.getItem(SESSION_KEYS.reloadForUpdate);
    if (!reloadsForMissingPart(reloadedFrom, release)) {
      return;
    }
    if (reloadAfterUpdate()) {
      sessionStorage.setItem(SESSION_KEYS.reloadForUpdate, release);
    }
  });
};

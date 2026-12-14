/*
 * After a new version is published, the service worker takes the new files
 * and clears the old ones. A tab that still runs the old version then fails
 * to load a part it has not loaded yet (a page, a section, the map), and
 * the crash page shows. Vite reports such a failure as `vite:preloadError`:
 * the tab is loaded anew instead, so it runs the new version.
 *
 * An edit page with unsaved changes holds the reload up with the browser's
 * own question (`useEditGuards`). If the part is still missing right after
 * a reload, it is not the update: the error goes on to the crash page, so a
 * broken release does not reload forever.
 */
import { SESSION_KEYS } from "@urahn/ui/storage-keys";

/** How long after a reload a missing part is no longer blamed on an update. */
export const RELOAD_GRACE_MS = 10_000;

/** Whether a part that failed to load is reason to load the tab anew. */
export const reloadsForMissingPart = (
  lastReload: number | null,
  now: number
): boolean => lastReload === null || now - lastReload > RELOAD_GRACE_MS;

const lastReloadAt = (): number | null => {
  const stored = sessionStorage.getItem(SESSION_KEYS.reloadForUpdate);
  const value = Number(stored);
  return stored === null || Number.isNaN(value) ? null : value;
};

export const reloadWhenPartsAreMissing = (): void => {
  globalThis.addEventListener("vite:preloadError", (event) => {
    const now = Date.now();
    if (!reloadsForMissingPart(lastReloadAt(), now)) {
      return;
    }
    // Handled here: the import does not reject, the tab starts anew.
    event.preventDefault();
    sessionStorage.setItem(SESSION_KEYS.reloadForUpdate, String(now));
    location.reload();
  });
};

/**
 * Loads the app anew as a private window would: without the service worker
 * and the files it keeps. After a new version was published, a tab can be
 * left with a service worker that no longer has the files of the version the
 * tab runs, and an ordinary reload then fails the same way again. Only the
 * app's own files are kept there; the trees live elsewhere and stay.
 *
 * Offline the kept files are the only way to start, so they stay.
 */
export const reloadAfresh = async (): Promise<void> => {
  const online = typeof navigator === "undefined" || navigator.onLine;
  try {
    if (online && "serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map(async (each) => await each.unregister())
      );
    }
    if (online && "caches" in globalThis) {
      const names = await caches.keys();
      await Promise.all(names.map(async (name) => await caches.delete(name)));
    }
  } finally {
    globalThis.location.reload();
  }
};

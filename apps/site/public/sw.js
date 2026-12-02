// Until December 2026 the web app itself lived at this address and left a
// service worker behind in the browsers that opened it. This one takes its
// place, clears what it cached and removes itself, so that those browsers
// see the site instead of the app's old shell.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
      await self.registration.unregister();
      const pages = await self.clients.matchAll({ type: "window" });
      for (const page of pages) {
        page.navigate(page.url);
      }
    })()
  );
});

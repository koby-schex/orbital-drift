const CACHE_NAME = "orbital-drift-v0.26.0-between21";
const CORE_ASSETS = [
  "./assets/threshold-vista.svg",
  "./assets/threshold-cinematic-premium.svg",
  "./assets/between-shelves.svg",
  "./assets/between-fold.svg",
  "./assets/between-veil.svg",
  "./assets/between-anchorage.svg",
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/deep-field.webp",
  "./assets/earth-albedo.webp",
  "./assets/parallel-rift.webp",
  "./assets/spirit-nebula.webp",
  "./assets/orbital-drift-icon.svg",
  "./assets/orbital-drift-icon-192.png",
  "./assets/orbital-drift-icon-512.png",
];

self.addEventListener("install", (event) => {
  // Keep the previous version available if a required asset fails to download.
  event.waitUntil(
    caches.open(CACHE_NAME)
      // An HTTP cache hit can otherwise install yesterday's shell under a new key.
      .then((cache) => cache.addAll(CORE_ASSETS.map((path) =>
        new Request(new URL(path, self.registration.scope), { cache: "reload" })
      )))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key.startsWith("orbital-drift-v") && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

// Navigation fallback applies only to pages owned by this app. Other apps,
// external links and network endpoints must remain under normal browser control.
function withinAppScope(request) {
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  return url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || !withinAppScope(event.request)) return;
  const scope = self.registration.scope;
  if (event.request.mode === "navigate") {
    const navigation = fetch(event.request).then(async (response) => {
      if (!response.ok || response.type === "opaque" || response.redirected ||
          new URL(response.url || event.request.url).origin !== new URL(scope).origin) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match("./index.html")) || response;
      }
      // An update can succeed online even when the device cannot cache it.
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put("./index.html", response.clone());
      } catch (error) {
        // Cache quota/private browsing failures are non-fatal.
      }
      return response;
    }).catch(async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match("./index.html")) || Response.error();
      } catch (error) {
        return Response.error();
      }
    });
    event.respondWith(navigation);
    return;
  }

  // Explicit same-origin shell assets only; never cache dynamic/private URLs.
  const requestUrl = new URL(event.request.url);
  const isCoreAsset = CORE_ASSETS.some((asset) =>
    new URL(asset, scope).pathname === requestUrl.pathname);
  if (!isCoreAsset) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.ok && response.type !== "opaque") {
        try { await cache.put(event.request, response.clone()); } catch (error) {
          // Storage quota/private-mode failures must not break online gameplay.
        }
      }
      return response;
    }),
  );
});

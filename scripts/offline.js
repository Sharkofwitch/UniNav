/* global version, assets */
const required = [
  "/",
  "/app",
  ...["map", "route", "room"].flatMap((scene) =>
    ["de", "en"].map((lang) => `/product/${scene}-${lang}.webp`),
  ),
  "/info",
  "/context.json",
  "/campus-dop.jpg",
  "/overview-light.svg",
  "/overview-dark.svg",
  "/api/campus",
  "/api/campus?demo",
  "/maplibre-gl-worker.mjs",
  "/maplibre-gl-shared.mjs",
  "/manifest.webmanifest",
  "/nav-192.png",
  "/nav-512.png",
  "/demo.webp",
  ...assets,
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(required))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("uninav-") && name !== version)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname;
  const navigation =
    request.mode === "navigate" &&
    /^\/(?:(?:r|b|p)\/[^/]+|route|info|app)?$/.test(path);
  const snapshot = path === "/api/campus";
  if (!navigation && !snapshot && !required.includes(path)) return;
  if (
    !navigation &&
    (request.headers.has("rsc") ||
      path === "/" ||
      path === "/app" ||
      path === "/info")
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const key = navigation
        ? path === "/info"
          ? "/info"
          : path === "/" && !url.searchParams.has("demo")
            ? "/"
            : "/app"
        : snapshot
          ? url.searchParams.has("demo")
            ? "/api/campus?demo"
            : "/api/campus"
          : path;
      const cached = await cache.match(key, { ignoreVary: true });
      // The precached URL has no fragment. Keep the original worker URL
      // (including Turbopack's #params bootstrap) as the response URL.
      if (cached && request.destination === "worker")
        return new Response(cached.body, { headers: cached.headers });
      if (cached && !navigation && !snapshot) return cached;
      try {
        const response = await fetch(request);
        if (snapshot && response.ok) {
          const { data, revision } = await response.clone().json();
          if (
            data?.id ===
              (url.searchParams.has("demo") ? "simulation" : "upb") &&
            revision
          )
            await cache.put(key, response.clone());
        }
        return !response.ok && cached ? cached : response;
      } catch (error) {
        if (cached) return cached;
        throw error;
      }
    })(),
  );
});

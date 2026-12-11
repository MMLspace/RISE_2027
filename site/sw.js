// RISE 2027 service worker: lets the app open fast and work offline.
// Live data (/api) is never cached.
const CACHE = "rise2027-v1";
const SHELL = ["/", "/index.html", "/backend.js", "/manifest.webmanifest", "/assets/logo.png", "/icons/icon-192.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.startsWith("/api")) return;
  // Network first (always the latest version), cache as a fallback when offline.
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok && (u.origin === location.origin || u.hostname.endsWith("cdnjs.cloudflare.com") || u.hostname.includes("fonts.g"))) {
        const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return r;
    }).catch(() => caches.match(e.request).then((m) => m || caches.match("/index.html")))
  );
});

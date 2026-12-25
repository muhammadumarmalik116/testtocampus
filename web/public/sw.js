// Test to Campus service worker: fast repeat visits, and public pages you can still read offline.
// Pages always come from the network first, so nobody sees old dates or prices while online.
// Only public pages are saved: they are the same for everyone. Quizzes, accounts and payments never are.
const VERSION = "ttc-v2";
const PAGES = "ttc-pages-v2";
const OFFLINE = "/offline";
const MAX_PAGES = 40;
const PUBLIC = /^\/($|(tests|dates|news|prep|calculator|mcqs|corrections|about)(\/|$))/;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll([OFFLINE, "/images/icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== PAGES).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

async function savePage(path, res) {
  const cache = await caches.open(PAGES);
  await cache.put(path, res);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_PAGES)).map((k) => cache.delete(k)));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isAsset = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/images/") || /\.(woff2?|png|svg|jpg|webp)$/.test(url.pathname);
  if (isAsset) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); event.waitUntil(caches.open(VERSION).then((c) => c.put(req, copy))); }
        return res;
      }))
    );
    return;
  }
  if (req.mode === "navigate") {
    const keep = PUBLIC.test(url.pathname);
    event.respondWith(fetch(req).then((res) => {
      if (keep && res.ok && !res.redirected) event.waitUntil(savePage(url.pathname, res.clone()));
      return res;
    }).catch(async () => (keep && await caches.match(url.pathname)) || caches.match(OFFLINE)));
  }
});

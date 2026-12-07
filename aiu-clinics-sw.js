/* aiu-clinics service worker: app opens without network.
   HTML: network-first with the HTTP cache bypassed, so a new upload always wins.
   Other same-origin GET (icons): cache-first, then network + cache.
   Cross-origin requests (the shared-store backend) are never intercepted. */
const CACHE = 'aiu-clinics-v10';
const APP = './aiu-clinics-12-305d3f5f.html';
const ASSETS = [APP, './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(ASSETS.map((u) => c.add(new Request(u, { cache: 'no-store' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    e.respondWith((async () => {
      try {
        const r = await fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }));
        if (r && r.ok) {
          const c = await caches.open(CACHE);
          await c.put(req, r.clone());
        }
        return r;
      } catch (err) {
        const hit = (await caches.match(req)) || (await caches.match(APP));
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r && r.ok) {
      const c = await caches.open(CACHE);
      await c.put(req, r.clone());
    }
    return r;
  })());
});

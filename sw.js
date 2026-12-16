const CACHE = 'dra-v1';

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.add(new Request('./', { cache: 'reload' }))).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('dra-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(r, { ignoreSearch: true });

    const net = fetch(r).then(res => {
      if (res && res.status === 200 && res.type === 'basic') { try { c.put(r, res.clone()); } catch (_) {} }
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }              
    const res = await net;
    if (res) return res;
    if (r.mode === 'navigate') {                             
      const root = await c.match('./');
      if (root) return root;
      for (const k of await c.keys()) { if (/\.html?$|\/$/.test(new URL(k.url).pathname)) return c.match(k); }
    }
    return new Response('You are Offline, and this file has not been saved yet. Open the app once while online.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  })());
});

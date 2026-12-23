// Online-only portal. No page, login, audit or external link cache.
const prefix = '2cia-pwa-icons:' + self.registration.scope + ':';
const name = prefix + 'v2-original';
const urls = ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png']
  .map(path => new URL(path, self.registration.scope).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // Only application icon assets can be cached, and never redirected responses.
    const cache = await caches.open(name);
    for (const url of urls) {
      try {
        const response = await fetch(url, {cache: 'reload', redirect: 'error'});
        if (response.ok && !response.redirected) await cache.put(url, response);
      } catch (_) {}
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode === 'navigate' ||
      !urls.includes(event.request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(name);
    return (await cache.match(event.request)) || fetch(event.request);
  })());
});

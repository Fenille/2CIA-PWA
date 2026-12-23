// Cache exclusively the public app icon. NEVER intercept navigations, Firebase,
// portal documents, photos, audit, POST requests or third-party URLs.
const prefix = '2cia-pwa-icons:' + self.registration.scope + ':';
const cacheName = prefix + 'v1';
const assets = ['icons/icon-192.png','icons/icon-512.png','icons/icon-180.png']
  .map(path => new URL(path, self.registration.scope).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    for (const url of assets) {
      const response = await fetch(url, {cache:'reload', redirect:'error'});
      if (!response.ok || response.redirected) throw new Error('Ícone não disponível');
      await cache.put(url,response);
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode === 'navigate' || !assets.includes(event.request.url)) return;
  event.respondWith(caches.open(cacheName).then(cache => cache.match(event.request.url)).then(response => response || fetch(event.request)));
});

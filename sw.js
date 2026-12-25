// A practice site may share its origin with unrelated offline applications.
const prefix = 'openstone-practice-' + self.registration.scope + '-';
const cacheName = prefix + 'dev-v1';
const entry = new URL('./index.html', self.registration.scope).href;
const files = ['index.html', 'app.webmanifest', 'design/icon-192.png', 'design/icon-512.png']
  .map(file => new URL(file, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(url => new Request(url, {cache: 'reload'})))
  ));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const target = url.href === self.registration.scope ? entry : url.href;
  if (!files.includes(target)) return;
  event.respondWith(caches.open(cacheName).then(async cache =>
    (await cache.match(target)) || fetch(event.request)
  ));
});

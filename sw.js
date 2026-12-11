/* Thakur Sri Radha Krishna Mandir - offline service worker.
   Pages: network first, so a new deploy shows up on the next load.
   Assets: cache first with a background refresh.
   Offline: falls back to the cached copy of the page. */
const VERSION = '2026-12-11-1';
const CACHE = 'rk-mandir-' + VERSION;
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './assets/img/front.webp',
  './assets/img/door.webp',
  './assets/img/sticker-faces.webp',
  './assets/fonts/noto-sub.woff2',
  './assets/fonts/tiro-sub.woff2'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === CACHE ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
      if (fallbackUrl) cache.put(fallbackUrl, response.clone());
    }
    return response;
  } catch (error) {
    const cached = (await cache.match(request)) ||
      (fallbackUrl ? await cache.match(fallbackUrl) : null);
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const update = fetch(request).then(function (response) {
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }).catch(function () { return cached; });
  return cached || update;
}

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, './index.html'));
    return;
  }
  event.respondWith(cacheFirst(request));
});

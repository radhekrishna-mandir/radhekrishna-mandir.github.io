/* ठाकुर श्री राधा कृष्ण मंदिर, सोनाडीह नं. 1, बलिया (उ.प्र.)
   Offline support for every page.
   Pages: network first, so a new deploy shows up on the next load.
   Assets: cache first with a background refresh.
   Offline: falls back to the cached copy of the page, then to the home page. */
const VERSION = '2026-12-13-12';
const CACHE = 'rk-mandir-' + VERSION;

const PAGES = [
  './',
  './index.html',
  './parichay.html',
  './itihas.html',
  './gallery.html',
  './sahbhagita.html',
  './sampark.html',
  './404.html'
];

const ASSETS = [
  './styles.css?v=3',
  './app.js?v=3',
  './manifest.json?v=2',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './assets/img/front.webp',
  './assets/img/door.webp',
  './assets/img/sticker-faces.webp',
  './assets/img/sticker-flute.webp',
  './assets/fonts/noto-dev.woff2',
  './assets/fonts/noto-lat.woff2',
  './assets/fonts/tiro-dev.woff2',
  './assets/fonts/tiro-lat.woff2',
  './assets/audio/radha-naam.m4a'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* one missing file must not break the whole install */
      return Promise.all(
        PAGES.concat(ASSETS).map(function (url) {
          return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
        })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    const home = await cache.match('./index.html');
    if (home) return home;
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
    event.respondWith(networkFirst(request));
    return;
  }
  /* styles and scripts follow the deploy, so a redesign is never half-applied */
  if (/\.(css|js)$/.test(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});

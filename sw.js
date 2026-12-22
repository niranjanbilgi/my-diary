// Vishu's Diary - simple offline helper
// Lets the app open even with no signal, and keeps itself up to date automatically.
var CACHE_NAME = 'vishus-diary-v2';
var CORE_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_FILES);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names.filter(function (name) { return name !== CACHE_NAME; })
             .map(function (name) { return caches.delete(name); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  // Never touch Google's own sign-in / Drive requests, those must always go live.
  if (event.request.url.indexOf('googleapis.com') !== -1 ||
      event.request.url.indexOf('accounts.google.com') !== -1) {
    return;
  }

  // Always ask the network for a truly fresh copy, not whatever the phone's
  // ordinary browser cache has lying around, so an update here never waits
  // on the phone's own cache to expire on its own.
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then(function (response) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
        return response;
      })
      .catch(function () {
        return caches.match(event.request).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
  );
});

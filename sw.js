/* Chantis Boong-Manager – Service Worker (Version mit VERSION in app.js abgleichen!) */
const CACHE = 'chantis-boong-manager-v1.1';
const DATEIEN = [
  './',
  './index.html',
  './style.css',
  './daten.js',
  './logik.js',
  './app.js',
  './manifest.json',
  './version.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(DATEIEN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // version.json immer frisch aus dem Netz (Update-Prüfung)
  if (url.pathname.endsWith('version.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request)));
    return;
  }
  // Netzwerk zuerst, Cache als Reserve (offline spielbar)
  event.respondWith(
    fetch(event.request).then(antwort => {
      if (event.request.method === 'GET' && antwort.ok) {
        const kopie = antwort.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, kopie));
      }
      return antwort;
    }).catch(() => caches.match(event.request))
  );
});

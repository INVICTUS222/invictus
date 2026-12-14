const CACHE_NAME = 'invictus-cache-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './responsive.css',
  './database.js',
  './calculations.js',
  './attendance.js',
  './marks.js',
  './planner.js',
  './settings.js',
  './app.js',
  './manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});

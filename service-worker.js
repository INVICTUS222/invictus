const CACHE_PREFIX = 'invictus-cache-';
const CACHE_NAME = `${CACHE_PREFIX}v21`;
const APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './responsive.css',
  './database.js',
  './calculations.js',
  './goals.js',
  './attendance.js',
  './marks.js',
  './planner.js',
  './notes.js',
  './chat.js',
  './analytics.js',
  './life.js',
  './profile.js',
  './menu.js',
  './more.js',
  './ai.js',
  './settings.js',
  // Step 13: auth.js + the placeholder firebase-config.js (all-null,
  // REPLACE_WITH_HARI_CONFIG). Only public web config identifiers may
  // ever go in that file — never a password or private key — and the
  // cache version must be bumped when HARI's real config is added.
  './firebase-config.js',
  './auth.js',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
];

function appShellUrls() {
  return new Set(APP_SHELL.map((path) => new URL(path, self.registration.scope).href));
}

self.addEventListener('install', (event) => {
  // Do not call skipWaiting() here. If an older INVICTUS page is open, the
  // new worker waits until those tabs close instead of replacing assets or
  // forcing a reload while HARI may have unsaved typing.
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter(
              (cacheName) =>
                cacheName.startsWith(CACHE_PREFIX) && cacheName !== CACHE_NAME
            )
            .map((cacheName) => caches.delete(cacheName))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  // Reserved for a future explicit, user-approved update action. The page
  // does not send this automatically.
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put('./index.html', response.clone());
    }
    return response;
  } catch (error) {
    const cachedPage =
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match('./index.html'));
    if (cachedPage) return cachedPage;
    throw error;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);

  const networkResponse = fetch(request)
    .then(async (response) => {
      if (response.ok) {
        await cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => cachedResponse);

  return cachedResponse || networkResponse;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const scopeUrl = new URL(self.registration.scope);

  // GitHub Pages project sites share an origin with other projects. Only
  // handle requests inside this app's own scope, such as /invictus/.
  if (url.origin !== scopeUrl.origin || !url.pathname.startsWith(scopeUrl.pathname)) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  // Cache only the known INVICTUS app-shell files. Other same-origin
  // requests are left to the browser and are not stored by INVICTUS.
  const shellUrl = new URL(url.pathname, scopeUrl.origin).href;
  if (!appShellUrls().has(shellUrl)) return;

  event.respondWith(staleWhileRevalidate(request));
});

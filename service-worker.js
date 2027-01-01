const CACHE_PREFIX = 'invictus-cache-';
const CACHE_NAME = `${CACHE_PREFIX}v45`;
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
  './subjects.js',
  './global-edu-data.js',
  './global-edu.js',
  './global-edu-ui.js',
  './planner.js',
  './notes.js',
  './chat.js',
  './analytics.js',
  './life.js',
  './profile.js',
  './menu.js',
  './more.js',
  './extras.js',
  './master.js',
  './master-ui.js',
  './study.js',
  './study-sims.js',
  './study-ui.js',
  './study.css',
  './ai.js',
  './settings.js',
  // Step 36: auth.js + firebase-config.js with HARI's real public web
  // config (project invictus-e9529). Only public web config identifiers
  // may ever go in that file — never a password or private key.
  './firebase-config.js',
  './accounts.js',
  './auth.js',
  './app.js',
  './sw-register.js',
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
  // Step 27: bypass HTTP cache so a mixed-version shell is never baked in.
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(
    APP_SHELL.map((path) => new Request(path, { cache: 'reload' })))));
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
  const scopeUrl = new URL(self.registration.scope);
  const url = new URL(request.url);
  // Step 27: only the app page itself may become the cached shell —
  // navigating to style.css/icon/etc must never poison offline launch.
  const isAppPage = url.pathname === scopeUrl.pathname ||
    url.pathname === `${scopeUrl.pathname}index.html`;

  try {
    const response = await fetch(request);
    if (response.ok && isAppPage) {
      try { await cache.put('./index.html', response.clone()); }
      catch { /* quota etc: navigation still succeeds */ }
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

async function staleWhileRevalidate(event, shellUrl) {
  const cache = await caches.open(CACHE_NAME);
  // Step 27: normalise cache key (query variants cannot bloat cache).
  const cachedResponse = await cache.match(shellUrl);
  const networkResponse = fetch(shellUrl)
    .then(async (response) => {
      if (response.ok) {
        try { await cache.put(shellUrl, response.clone()); }
        catch { /* serve network response anyway */ }
      }
      return response;
    })
    .catch(() => cachedResponse);
  event.waitUntil(networkResponse.catch(() => null));
  // Step 30: JS/CSS network-first (cache fallback offline) so a
  // publish never mixes new HTML with old scripts for one load.
  return networkResponse;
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

  event.respondWith(staleWhileRevalidate(event, shellUrl));
});

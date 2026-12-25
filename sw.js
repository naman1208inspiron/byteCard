const CACHE_NAME = 'bytecards-v11';
const SHELL_ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL_ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.pathname.endsWith('cards.json') || url.pathname.endsWith('index.html') || url.pathname.endsWith('/')) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' })
        .then((res) => {
          // stored without "?t=...", so there is one copy of cards.json and it is found when offline
          if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(url.origin + url.pathname, copy)); }
          return res;
        })
        .catch(() => caches.match(url.origin + url.pathname))
    );
    return;
  }
  // Styles, icons and fonts come from CDNs: keep a copy, so the app also looks right offline
  const cdn = /(^|\.)(tailwindcss\.com|unpkg\.com|googleapis\.com|gstatic\.com)$/.test(url.hostname);
  if (e.request.method !== 'GET' || (url.origin !== self.location.origin && !cdn)) return;
  e.respondWith(caches.match(e.request).then((cached) => cached || fetch(e.request).then((res) => {
    if (cdn && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)); }
    return res;
  })));
});

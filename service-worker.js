// Service worker: keeps the app files for offline use. Network first, so updates show at once.
// CACHE holds the version: bump it on every release.
const CACHE = 'w2w-v2.13.43';
const ASSETS = ['./', './index.html', './styles.css', './translations.js', './watchlist.js', './firebase-sync.js', './firebase-config.js', './logo-mark.png', './favicon-64.png', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Network first so updates appear immediately; cache is the offline fallback. API calls are not cached.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // revalidate with the server instead of trusting the browser's HTTP cache (GitHub Pages caches for 10 min)
  const req = e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(
    fetch(req)
      .then(res => {
        // only good responses go into the cache, so an error page never replaces a working copy
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

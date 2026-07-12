const CACHE_NAME = 'careerpilot-cache-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-512.png'
];

// Install Event
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event (Network-first falling back to cache)
self.addEventListener('fetch', (e) => {
  // Only cache GET requests
  if (e.request.method !== 'GET') return;
  
  // Do not try to intercept API calls or dev-server specific resources
  const url = new URL(e.request.url);
  if (url.pathname.startsWith('/api') || url.hostname === 'localhost' && url.port === '8000') {
    return;
  }

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        // Clone response and save to cache if successful
        if (res.status === 200) {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(e.request, resClone);
          });
        }
        return res;
      })
      .catch(() => {
        return caches.match(e.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          // Fallback if resource is not cached (e.g. index.html)
          if (e.request.mode === 'navigate') {
            return caches.match('/');
          }
        });
      })
  );
});

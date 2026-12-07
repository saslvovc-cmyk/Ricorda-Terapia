const CACHE_NAME = 'mediremind-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-first so updates on GitHub Pages / Vercel / localhost appear immediately,
  // with cache fallback when offline.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action || 'focus';
  const data = event.notification.data || {};
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const payload = {
        type: 'NOTIFICATION_ACTION',
        action,
        data
      };

      if (clients.length > 0) {
        const client = clients[0];
        client.postMessage(payload);
        if ('focus' in client) {
          return client.focus();
        }
        return;
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow('./index.html').then((newClient) => {
          if (newClient) {
            setTimeout(() => newClient.postMessage(payload), 800);
          }
        });
      }
    })
  );
});

// sw.js - Service Worker untuk PWA AmbulanGo
// Fungsi: Caching, offline support, background sync

const CACHE_NAME = 'ambulango-v1';
const CACHE_DYNAMIC = 'ambulango-dynamic-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/style.css',
  '/config.js',
  '/calculator.js',
  '/ui.js',
  '/map.js',
  '/reguler.js',
  '/sos.js',
  '/event.js',
  '/main.js',
  '/gas_proxy.gs',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@300;400;500;600;700&display=swap'
];

// Install event - cache files
self.addEventListener('install', event => {
  console.log('Service Worker: Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: Caching files');
        return cache.addAll(urlsToCache);
      })
      .catch(err => console.warn('Cache addAll error:', err))
  );
  self.skipWaiting();
});

// Activate event - cleanup old caches
self.addEventListener('activate', event => {
  console.log('Service Worker: Activating...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME && cacheName !== CACHE_DYNAMIC) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch event - cache first, fallback to network
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests except Google APIs
  if (url.origin !== location.origin && !url.origin.includes('googleapis.com') && !url.origin.includes('fonts.googleapis.com')) {
    return;
  }

  // For Google APIs, use network first
  if (url.origin.includes('googleapis.com')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.status === 200) {
            const clonedRes = response.clone();
            caches.open(CACHE_DYNAMIC).then(cache => {
              cache.put(request, clonedRes);
            });
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Cache first for local assets
  event.respondWith(
    caches.match(request)
      .then(response => {
        if (response) {
          return response;
        }
        return fetch(request)
          .then(response => {
            if (!response || response.status !== 200 || response.type === 'error') {
              return response;
            }
            const clonedRes = response.clone();
            caches.open(CACHE_DYNAMIC).then(cache => {
              cache.put(request, clonedRes);
            });
            return response;
          })
          .catch(() => {
            // Offline fallback
            if (request.destination === 'document') {
              return caches.match('/index.html');
            }
            return null;
          });
      })
  );
});

// Background sync untuk SOS messages
self.addEventListener('sync', event => {
  if (event.tag === 'sync-sos') {
    event.waitUntil(
      // Implementation untuk retry SOS messages saat online
      Promise.resolve()
    );
  }
});

// Push notifications (optional)
self.addEventListener('push', event => {
  const options = {
    body: event.data ? event.data.text() : 'AmbulanGo Notification',
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    vibrate: [100, 50, 100],
    tag: 'ambulango-notification',
    requireInteraction: true
  };

  event.waitUntil(
    self.registration.showNotification('🚑 AmbulanGo', options)
  );
});

// Notification click handler
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

console.log('Service Worker loaded');

// ConnectED PWA Service Worker
// Caches app shell and API responses for offline use

const CACHE_NAME = 'connected-v1';
const STATIC_CACHE = 'connected-static-v1';
const API_CACHE = 'connected-api-v1';

// App shell — routes that should work offline
const APP_SHELL = [
  '/',
  '/student',
  '/courses',
  '/gradebook',
  '/discussions',
  '/library',
  '/calendar',
  '/messages',
  '/notifications',
];

// Static assets to precache
const STATIC_ASSETS = [
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
];

// API routes to cache (stale-while-revalidate)
const CACHEABLE_API_ROUTES = [
  '/api/courses',
  '/api/grades',
  '/api/dashboard/student',
  '/api/library/resources',
  '/api/writing/templates',
  '/api/notifications',
];

// ─── Install ─────────────────────────────────────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE).then(cache => cache.addAll(STATIC_ASSETS).catch(() => {})),
      caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL).catch(() => {})),
    ]).then(() => self.skipWaiting())
  );
});

// ─── Activate ────────────────────────────────────────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME && k !== STATIC_CACHE && k !== API_CACHE)
          .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ─── Fetch strategy ──────────────────────────────────────────────────────────
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin GETs
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // API routes: stale-while-revalidate
  if (url.pathname.startsWith('/api/')) {
    const isCacheable = CACHEABLE_API_ROUTES.some(r => url.pathname.startsWith(r));
    if (!isCacheable) return;

    event.respondWith(
      caches.open(API_CACHE).then(async cache => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then(response => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => null);

        // Return cached immediately, update in background
        return cached ?? networkFetch ?? new Response(
          JSON.stringify({ ok: false, error: 'Offline — cached data unavailable' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      })
    );
    return;
  }

  // Navigation requests: network-first with app shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(request).then(cached =>
          cached ?? caches.match('/student') ?? new Response('Offline', { status: 503 })
        )
      )
    );
    return;
  }

  // Static assets: cache-first
  event.respondWith(
    caches.match(request).then(cached =>
      cached ?? fetch(request).then(response => {
        if (response.ok && (request.url.includes('/icon') || request.url.includes('/font'))) {
          caches.open(STATIC_CACHE).then(cache => cache.put(request, response.clone()));
        }
        return response;
      })
    )
  );
});

// ─── Background sync for offline form submissions ────────────────────────────
self.addEventListener('sync', event => {
  if (event.tag === 'sync-attendance') {
    event.waitUntil(syncPendingAttendance());
  }
  if (event.tag === 'sync-messages') {
    event.waitUntil(syncPendingMessages());
  }
});

async function syncPendingAttendance() {
  // Reads pending records from IndexedDB and POSTs them
  // Implementation would use idb library in production
}

async function syncPendingMessages() {
  // Same pattern for queued message sends
}

// ─── Push notifications ──────────────────────────────────────────────────────
self.addEventListener('push', event => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(
    self.registration.showNotification(data.title ?? 'ConnectED', {
      body: data.body ?? '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { deepLink: data.deepLink ?? '/notifications' },
      actions: [
        { action: 'view',    title: 'View'    },
        { action: 'dismiss', title: 'Dismiss' },
      ],
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  if (event.action === 'dismiss') return;
  const deepLink = event.notification.data?.deepLink ?? '/notifications';
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(clients => {
      const existing = clients.find(c => c.url.includes(self.location.origin));
      if (existing) { existing.focus(); existing.navigate(deepLink); }
      else self.clients.openWindow(deepLink);
    })
  );
});

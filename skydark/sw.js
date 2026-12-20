// Build replaces these markers with an immutable public-asset revision/list.
const CACHE_NAME = 'skydark-public-b1c899aaeeb5f3b2';
const PUBLIC_ASSETS = ["/skydark/assets/index-DH8vD1Db.css","/skydark/assets/index-DUTLwkSj.js","/skydark/favicon.svg","/skydark/icons/apple-touch-icon.png","/skydark/icons/icon-192.png","/skydark/icons/icon-512.png","/skydark/icons/maskable-512.png","/skydark/manifest.webmanifest","/skydark/offline.html"];
const OFFLINE_URL = '/skydark/offline.html';

self.addEventListener('message', event => {
  if (event.data?.type === 'SKYDARK_ENABLE_PUSH') event.waitUntil(self.skipWaiting());
  if (event.data?.type === 'SKYDARK_PUSH_READY') event.ports?.[0]?.postMessage({ pushVersion: 1 });
});
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { /* Always display a visible fallback. */ }
  const title = typeof data.title === 'string' ? data.title.slice(0, 120) : 'SkyDark';
  event.waitUntil(self.registration.showNotification(title, {
    body: typeof data.body === 'string' ? data.body.slice(0, 300) : 'There is an update to your family’s chores.',
    icon: '/skydark/icons/icon-192.png', badge: '/skydark/icons/icon-192.png',
    tag: typeof data.tag === 'string' ? data.tag.slice(0, 100) : 'skydark-chores',
    data: { url: '/skydark/?view=chores' },
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      const url = new URL(client.url);
      if (url.origin === self.location.origin && ['/skydark/', '/skydark/index.html'].includes(url.pathname)) {
        client.postMessage({ type: 'SKYDARK_OPEN_CHORES' }); await client.focus(); return;
      }
    }
    await self.clients.openWindow('/skydark/?view=chores');
  })());
});

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PUBLIC_ASSETS.map(url => new Request(url, { cache: 'reload' })))));
  // Updates wait for existing tabs to close. Never reload an unsaved editor.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('skydark-public-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('Authorization')) return;
  // API responses, Cast pages/SDKs, credentials and other applications never
  // enter this cache. Only this exact public asset list can be cached.
  if (request.mode === 'navigate' && ['/skydark/', '/skydark/index.html'].includes(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response.status < 500) return response;
      } catch { /* Offline launch uses a public reconnect page, not family data. */ }
      return (await caches.open(CACHE_NAME)).match(OFFLINE_URL).then(response => response || Response.error());
    })());
    return;
  }
  if (url.search || !PUBLIC_ASSETS.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME), cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic' && !response.redirected) await cache.put(request, response.clone());
    return response;
  })());
});

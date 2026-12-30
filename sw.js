// AAHL Lab — Smart Offline-Ready Service Worker (v4.68)
const CACHE_NAME = 'aahl-lab-pwa-v4.68';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles/tokens.css?v=4.68',
  './styles.css?v=4.68',
  './catalog.js?v=4.68',
  './js/shared/config.js?v=4.68',
  './js/shared/event-bus.js?v=4.68',
  './js/shared/clinical-engine.js?v=4.68',
  './js/shared/pdf-share.js?v=4.68',
  './js/shared/diagnostics.js?v=4.68',
  './js/modules/sync-outbox.js?v=4.68',
  './js/modules/storage-pwa.js?v=4.68',
  './js/modules/hdd-backup.js?v=4.68',
  './js/modules/cdss-guard.js?v=4.68',
  './js/modules/elrahma-inbox.js?v=4.68',
  './js/modules/command-center.js?v=4.68',
  './js/modules/v4-vault-qtv.js?v=4.68',
  './js/modules/diagnostics-panel.js?v=4.68',
  './js/modules/camera-grabber.js?v=4.68',
  './js/modules/batch-registration.js?v=4.68',
  './js/modules/micro-bench-editor.js?v=4.68',
  './js/cloud-auth.js?v=4.68',
  './js/qr-code.js?v=4.68',
  './js/lis-core.js?v=4.68',
  './js/auth-gate.js?v=4.68',
  './micro.html',
  './r.html',
  './b.html',
  './p.html',
  './v.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        CORE_ASSETS.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {}))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // NEVER intercept Firebase Firestore API, Google/Firebase Auth OAuth hosts, or external AI APIs — always live network
  if (url.hostname.includes('firestore.googleapis.com') ||
      url.hostname.includes('identitytoolkit.googleapis.com') ||
      url.hostname.includes('securetoken.googleapis.com') ||
      url.hostname.includes('generativelanguage.googleapis.com') ||
      url.hostname.endsWith('.firebaseapp.com') ||
      url.hostname === 'apis.google.com' ||
      url.hostname === 'accounts.google.com' ||
      (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/'))) {
    return;
  }

  // Network-First (bypassing stale HTTP max-age cache via 'no-cache' ETag revalidation)
  // so GitHub Pages updates apply immediately when online, with instant offline fallback!
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((netRes) => {
          if (netRes && netRes.status === 200) {
            const copy = netRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return netRes;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 503, statusText: 'Offline' });
        }))
    );
    return;
  }

  // Cache-First for external CDN libraries (jsPDF, html2canvas, fonts) so PDF generation works offline too!
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((netRes) => {
        if (netRes && netRes.status === 200) {
          const copy = netRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return netRes;
      }).catch(() => cached || new Response('', { status: 503, statusText: 'Offline' }));
    })
  );
});

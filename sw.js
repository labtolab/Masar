// AAHL Lab — Smart Offline-Ready Service Worker (v3.10)
const CACHE_NAME = 'aahl-lab-pwa-v4.26';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './catalog.js',
  './js/cloud-auth.js',
  './js/qr-code.js',
  './js/lis-core.js',
  './js/auth-gate.js',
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
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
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

  // NEVER intercept Firebase Firestore API or external AI APIs — always live network
  if (url.hostname.includes('firestore.googleapis.com') ||
      url.hostname.includes('identitytoolkit.googleapis.com') ||
      url.hostname.includes('securetoken.googleapis.com') ||
      url.hostname.includes('generativelanguage.googleapis.com')) {
    return;
  }

  // Network-First for same-origin app files so GitHub Pages updates apply immediately when online,
  // with instant offline cache fallback when internet is disconnected!
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((netRes) => {
          if (netRes && netRes.status === 200) {
            const copy = netRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return netRes;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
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
      }).catch(() => cached);
    })
  );
});

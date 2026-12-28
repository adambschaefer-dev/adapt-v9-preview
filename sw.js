const CACHE_NAME = 'adapt-v9-shell-r3';
const CORE_ASSETS = [
  './',
  './index.html',
  './fonts.css',
  './styles.css',
  './styles-v4.css',
  './styles-v6.css',
  './styles-v7-theme.css',
  './styles-v9.css',
  './favicon.svg',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './fonts/Inter-400.woff2',
  './fonts/Inter-500.woff2',
  './fonts/Inter-600.woff2',
  './fonts/Inter-700.woff2',
  './fonts/SpaceGrotesk-600.woff2',
  './fonts/SpaceGrotesk-700.woff2',
  './js/main.js',
  './js/v4-extras.js',
  './js/v6-crests.js',
  './js/v6-audio.js',
  './js/v6-motion.js',
  './js/v9-audio-mixer.js',
  './js/v9-brain.js',
  './js/v9-engine.js',
  './js/v7-theme.js',
  './js/utils.js',
  './js/store.js',
  './js/avatar3d.js',
  './js/cameraAvatar.js',
  './js/data/catalog.js',
  './js/data/sources.js',
  './js/data/lessons.js',
  './js/data/experiments.js',
  './js/data/play.js',
  './js/components/adaptation.js',
  './js/components/focus.js',
  './js/components/patterns.js',
  './js/components/experiments.js',
  './js/components/radar.js',
  './js/components/map90.js',
  './js/components/replay.js',
  './js/components/shareCard.js',
  './js/components/mosaic.js',
  './js/components/play.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
  );
});

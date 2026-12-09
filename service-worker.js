// Offline support: keeps a copy of every app file on the tablet so the
// app opens with no internet. Bump VERSION whenever app files change so
// tablets pick up the update the next time they're online.
const VERSION = 'ect-v1.0.0-dev-33'; // keep equal to APP_VERSION in src/store.js
const FILES = [
  './', './index.html', './manifest.webmanifest', './styles/terminal.css',
  './src/app.js', './src/store.js', './src/generator.js', './src/economy.js', './src/content.js', './src/rng.js',
  './src/diagnostics.js', './src/sound.js', './src/fieldmap.js', './src/codex.js', './src/warplan.js', './src/wear.js', './src/permissions.js', './src/insignia.js', './src/commendations.js', './src/demo.js', './src/karma.js', './src/graphics.js', './src/distort.js', './src/startup.js', './src/arrange.js', './src/annex.js', './src/souvenir.js', './src/gif.js', './src/testing.js', './src/leaderboard.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/emblem.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache first: the field has no internet, so never wait on the network.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});

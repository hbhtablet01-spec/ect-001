// Offline support: keeps a copy of every app file on the tablet so the
// app opens with no internet. Bump VERSION whenever app files change so
// tablets pick up the update the next time they're online.
const VERSION = 'ect-v1.0.0-dev-48'; // keep equal to APP_VERSION in src/store.js
// Developer Mode → UPDATES → HOLD UPDATES makes an empty cache with this name. While it exists,
// a new version refuses to install, so the tablet keeps the version it has. Keep this check in
// every future version: it is the NEW version's install that has to honor it.
const HOLD = 'ect-hold';
const FILES = [
  './', './index.html', './manifest.webmanifest', './styles/terminal.css',
  './src/app.js', './src/store.js', './src/generator.js', './src/economy.js', './src/content.js', './src/rng.js',
  './src/diagnostics.js', './src/sound.js', './src/fieldmap.js', './src/codex.js', './src/warplan.js', './src/wear.js', './src/permissions.js', './src/insignia.js', './src/commendations.js', './src/demo.js', './src/karma.js', './src/graphics.js', './src/distort.js', './src/startup.js', './src/arrange.js', './src/annex.js', './src/souvenir.js', './src/gif.js', './src/testing.js', './src/leaderboard.js', './src/tutorial.js', './src/access.js', './src/merge.js', './src/departments.js', './src/devlock.js', './src/devpass.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/emblem.png',
];

// Each file is fetched at an address that is new for every version (?v=...). GitHub Pages keeps
// copies of files on its servers for up to 10 minutes, so without this a new version could be
// saved together with an OLD copy of some files (seen with dev-33: new version number, old
// loading screen). The copy is saved under the plain address, which is what the app asks for.
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    if (self.registration?.active && await caches.has(HOLD)) throw new Error('updates held on this tablet'); // the installed version stays
    const cache = await caches.open(VERSION);
    await Promise.all(FILES.map(async (f) => {
      const res = await fetch(new Request(`${f}?v=${encodeURIComponent(VERSION)}`, { cache: 'reload' }));
      if (!res.ok) throw new Error(`${f}: ${res.status}`); // keep the old version rather than save a broken one
      await cache.put(f, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== HOLD).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache first: the field has no internet, so never wait on the network.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});

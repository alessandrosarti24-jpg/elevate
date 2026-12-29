// Keeps Elevate on the phone so it opens without a connection. build.mjs fills in the lists.
const SHELL = {{shell}};      // needed to open the app
const PHOTOS = {{photos}};    // exercise photos, saved in the background
const SHELL_CACHE = 'elevate-shell-{{shellVersion}}', PHOTO_CACHE = 'elevate-photos-{{photosVersion}}';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL_CACHE)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: u.startsWith('/assets/') ? 'default' : 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('elevate-') && k !== SHELL_CACHE && k !== PHOTO_CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// The page asks for this once the app is on screen. A photo that fails is tried again next time.
async function savePhotos() {
  const cache = await caches.open(PHOTO_CACHE);
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  for (const u of PHOTOS) if (!have.has(u)) { try { await cache.add(u); } catch (e) {} }
}
self.addEventListener('message', (e) => { if (e.data === 'photos') e.waitUntil(savePhotos()); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/.well-known/')) return;
  // Pages open from the phone at once. A new version downloads meanwhile and shows at the next opening.
  const key = e.request.mode === 'navigate' ? '/' : e.request;
  e.respondWith(caches.match(key).then((hit) => hit || fetch(e.request)));
});

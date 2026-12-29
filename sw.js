// Keeps Elevate on the phone so it opens without a connection. build.mjs fills in the lists.
const SHELL = ["/","/manifest.webmanifest","/assets/archivo.39e5ac09cb.woff2","/assets/react.f5d719aa39.js","/assets/app.52f9ea582a.js","/icons/apple-touch.png","/icons/icon-192.png","/icons/icon-512.png","/icons/maskable-192.png","/icons/maskable-512.png"];      // needed to open the app
const PHOTOS = ["/exercises/abroll-0.webp","/exercises/abroll-1.webp","/exercises/arnold-0.webp","/exercises/arnold-1.webp","/exercises/ball-curl-0.webp","/exercises/ball-curl-1.webp","/exercises/bb-bench-0.webp","/exercises/bb-bench-1.webp","/exercises/bench-dips-0.webp","/exercises/bench-dips-1.webp","/exercises/cable-curl-0.webp","/exercises/cable-curl-1.webp","/exercises/cable-lat-0.webp","/exercises/cable-lat-1.webp","/exercises/cable-rear-0.webp","/exercises/cable-rear-1.webp","/exercises/cable-row-0.webp","/exercises/cable-row-1.webp","/exercises/chest-dips-0.webp","/exercises/chest-dips-1.webp","/exercises/climber-0.webp","/exercises/climber-1.webp","/exercises/close-pd-0.webp","/exercises/close-pd-1.webp","/exercises/close-push-0.webp","/exercises/close-push-1.webp","/exercises/conc-curl-0.webp","/exercises/conc-curl-1.webp","/exercises/db-bench-0.webp","/exercises/db-bench-1.webp","/exercises/db-calf-0.webp","/exercises/db-calf-1.webp","/exercises/db-curl-0.webp","/exercises/db-curl-1.webp","/exercises/db-fly-0.webp","/exercises/db-fly-1.webp","/exercises/db-press-0.webp","/exercises/db-press-1.webp","/exercises/db-row-0.webp","/exercises/db-row-1.webp","/exercises/deadbug-0.webp","/exercises/deadbug-1.webp","/exercises/ez-curl-0.webp","/exercises/ez-curl-1.webp","/exercises/face-pull-0.webp","/exercises/face-pull-1.webp","/exercises/front-raise-0.webp","/exercises/front-raise-1.webp","/exercises/ghr-0.webp","/exercises/ghr-1.webp","/exercises/goblet-0.webp","/exercises/goblet-1.webp","/exercises/goodmorning-0.webp","/exercises/goodmorning-1.webp","/exercises/hack-0.webp","/exercises/hack-1.webp","/exercises/hammer-curl-0.webp","/exercises/hammer-curl-1.webp","/exercises/hang-leg-0.webp","/exercises/hang-leg-1.webp","/exercises/hipthrust-0.webp","/exercises/hipthrust-1.webp","/exercises/incline-curl-0.webp","/exercises/incline-curl-1.webp","/exercises/incline-lev-0.webp","/exercises/incline-lev-1.webp","/exercises/kickback-0.webp","/exercises/kickback-1.webp","/exercises/legpress-0.webp","/exercises/legpress-1.webp","/exercises/lev-chest-0.webp","/exercises/lev-chest-1.webp","/exercises/low-cross-0.webp","/exercises/low-cross-1.webp","/exercises/lp-calf-0.webp","/exercises/lp-calf-1.webp","/exercises/lunges-0.webp","/exercises/lunges-1.webp","/exercises/lying-curl-0.webp","/exercises/lying-curl-1.webp","/exercises/mach-press-0.webp","/exercises/mach-press-1.webp","/exercises/mil-press-0.webp","/exercises/mil-press-1.webp","/exercises/oh-cable-0.webp","/exercises/oh-cable-1.webp","/exercises/oh-db-0.webp","/exercises/oh-db-1.webp","/exercises/one-db-row-0.webp","/exercises/one-db-row-1.webp","/exercises/one-legext-0.webp","/exercises/one-legext-1.webp","/exercises/pecdeck-0.webp","/exercises/pecdeck-1.webp","/exercises/plate-raise-0.webp","/exercises/plate-raise-1.webp","/exercises/preacher-0.webp","/exercises/preacher-1.webp","/exercises/pullthrough-0.webp","/exercises/pullthrough-1.webp","/exercises/pullups-0.webp","/exercises/pullups-1.webp","/exercises/pushdown-0.webp","/exercises/pushdown-1.webp","/exercises/pushups-0.webp","/exercises/pushups-1.webp","/exercises/rdl-0.webp","/exercises/rdl-1.webp","/exercises/rev-mach-0.webp","/exercises/rev-mach-1.webp","/exercises/rope-pushdown-0.webp","/exercises/rope-pushdown-1.webp","/exercises/seated-curl-0.webp","/exercises/seated-curl-1.webp","/exercises/seated-lat-0.webp","/exercises/seated-lat-1.webp","/exercises/skull-0.webp","/exercises/skull-1.webp","/exercises/smith-calf-0.webp","/exercises/smith-calf-1.webp","/exercises/smith-squat-0.webp","/exercises/smith-squat-1.webp","/exercises/split-0.webp","/exercises/split-1.webp","/exercises/squat-0.webp","/exercises/squat-1.webp","/exercises/stand-calf-0.webp","/exercises/stand-calf-1.webp","/exercises/stand-curl-0.webp","/exercises/stand-curl-1.webp","/exercises/stepup-0.webp","/exercises/stepup-1.webp","/exercises/straight-pd-0.webp","/exercises/straight-pd-1.webp","/exercises/tbar-0.webp","/exercises/tbar-1.webp","/exercises/upright-0.webp","/exercises/upright-1.webp"];    // exercise photos, saved in the background
const SHELL_CACHE = 'elevate-shell-0b03c0daa9', PHOTO_CACHE = 'elevate-photos-0896ead2e5';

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

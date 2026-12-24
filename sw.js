const VERSION = 'a991e89ce0b6';
const BODY_V = '645e0d81f9';
const VISION_V = '1ddff206db';
const PRECACHE = ["/sfj/_expo/static/js/web/engine-32f359063a3ed96fbde0a9990f468fd5.js","/sfj/_expo/static/js/web/entry-3d7a6e1618587078cf8d558895c9b210.js","/sfj/_expo/static/js/web/generate-92794709a76d894d4d2c98e8bd3226cd.js","/sfj/_expo/static/js/web/index-22f4797ea2f5017db19017d1ca163f28.js","/sfj/_expo/static/js/web/instructions-48a86f95ed54d958478fba2cc93e1975.js","/sfj/assets/node_modules/expo-router/assets/arrow_down.017bc6ba3fc25503e5eb5e53826d48a8.png","/sfj/assets/node_modules/expo-router/assets/error.d1ea1496f9057eb392d5bbf3732a61b7.png","/sfj/assets/node_modules/expo-router/assets/file.19eeb73b9593a38f8e9f418337fc7d10.png","/sfj/assets/node_modules/expo-router/assets/forward.d8b800c443b8972542883e0b9de2bdc6.png","/sfj/assets/node_modules/expo-router/assets/pkg.ab19f4cbc543357183a20571f68380a3.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","/sfj/assets/node_modules/expo-router/assets/react-navigation/elements/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png","/sfj/assets/node_modules/expo-router/assets/sitemap.412dd9275b6b48ad28f5e3d81bb1f626.png","/sfj/assets/node_modules/expo-router/assets/unmatched.20e71bdf79e3a97bf55fd9e164041578.png","/sfj/favicon.ico","/sfj/icon-180.png","/sfj/icon-192.png","/sfj/icon-512.png","/sfj/","/sfj/manifest.json","/sfj/sql-wasm.js","/sfj/sql-wasm.wasm"];
// SFJ service worker: the app opens from the phone's cache, instantly and offline.
// scripts/make-sw.mjs puts VERSION, PRECACHE (every file of the app), BODY_V and VISION_V above this line.
//
//   install              caches every file of this version (hashed bundles already cached are reused)
//   pages                the cached app at once if the network takes longer than 0.8 s; a fresh copy
//                        when it is quick. The cache itself only changes when a new version installs,
//                        so the cached page always matches the cached bundles.
//   app files            cache first (sql-wasm, icons, manifest, bundles)
//   /sfj/ex/…            exercise animation frames: cache first (they never change)
//   /sfj/body/<hash>/…   the FUTURE ME 3D body: cache first (a new hash means a new folder)
//   /sfj/vision/<hash>/… the photo outline tracer: the same, downloaded the first time you use it
//   anything else        network first, the cached copy when offline or slow
/* global VERSION, PRECACHE, BODY_V, VISION_V */
const APP = 'sfj-app-v1';
const EX = 'sfj-ex-v1';
const BODY = 'sfj-body-v1';
const VISION = 'sfj-vision-v1';
const META = 'sfj-meta';
const ROOT = new URL(self.registration.scope).pathname.replace(/\/$/, ''); // e.g. /sfj
const FILES = new Set(PRECACHE);
const PAGE = ROOT + '/';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(APP);
    // All or nothing: if a file fails, this version does not install and the browser tries again later.
    const fresh = await Promise.all(PRECACHE.map(async (u) => {
      if (u.includes('/_expo/') && (await c.match(u))) return null;
      const res = await fetch(u, { cache: 'reload' });
      if (!res.ok) throw new Error(`${u}: ${res.status}`);
      return [u, res];
    }));
    await Promise.all(fresh.filter(Boolean).map(([u, res]) => c.put(u, res)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Keep this version's files and the previous version's (a page still open on it may lazy-load
    // a chunk), drop everything older. The full edition (/sfj/full/) manages itself.
    const meta = await caches.open(META);
    const prevRes = await meta.match('precache');
    const keep = new Set([...PRECACHE, ...(prevRes ? await prevRes.json() : [])]);
    const c = await caches.open(APP);
    for (const req of await c.keys()) {
      const p = new URL(req.url).pathname;
      if (!p.startsWith(ROOT + '/full/') && !keep.has(p)) await c.delete(req);
    }
    await meta.put('precache', new Response(JSON.stringify(PRECACHE)));
    for (const [name, dir, v] of [[BODY, 'body', BODY_V], [VISION, 'vision', VISION_V]]) {
      if (!v) continue;
      const b = await caches.open(name);
      for (const req of await b.keys()) if (!new URL(req.url).pathname.startsWith(`${ROOT}/${dir}/${v}/`)) await b.delete(req);
    }
    await self.clients.claim();
  })());
});

async function cacheFirst(cacheName, req) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(req, res.clone());
  return res;
}

const after = (ms, value) => new Promise((r) => setTimeout(() => r(value), ms));

/** The app page: fresh if the network answers quickly, otherwise the cached copy right away. */
async function page(e) {
  const cached = await caches.match(PAGE, { cacheName: APP });
  // no-cache: revalidate with GitHub Pages instead of reusing its 10-minute HTTP cache.
  const net = fetch(e.request, { cache: 'no-cache' });
  if (!cached) return net;
  e.waitUntil(net.catch(() => {}));
  return Promise.race([net.then((r) => (r.ok ? r : cached), () => cached), after(800, cached)]);
}

/** Other files: network first, the cached copy when offline or after 3 s. */
async function networkFirst(e, key) {
  const c = await caches.open(APP);
  const net = fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok || res.status === 404) c.put(key ?? e.request, res.clone());
    return res;
  });
  const cached = await c.match(key ?? e.request);
  if (!cached) return net;
  e.waitUntil(net.catch(() => {}));
  return Promise.race([net.catch(() => cached), after(3000, cached)]);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(ROOT + '/')) return;
  const path = url.pathname;
  if (path.startsWith(ROOT + '/ex/')) return e.respondWith(cacheFirst(EX, req));
  if (path.startsWith(ROOT + '/body/')) return e.respondWith(cacheFirst(BODY, req));
  if (path.startsWith(ROOT + '/vision/')) return e.respondWith(cacheFirst(VISION, req));
  const full = path.startsWith(ROOT + '/full/') || path === ROOT + '/full';
  if (req.mode === 'navigate') return e.respondWith(full ? networkFirst(e, ROOT + '/full/') : page(e));
  if (FILES.has(path) || path.includes('/_expo/') || path.includes('/assets/')) return e.respondWith(cacheFirst(APP, req));
  e.respondWith(networkFirst(e));
});

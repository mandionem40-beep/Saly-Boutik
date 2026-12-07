/* Saly Boutik — page commerciale disponible même avec une connexion faible ou coupée. */
const VERSION = "salyqr-v3";
const PAGES = `${VERSION}-pages`;
const ASSETS = `${VERSION}-assets`;
const MEDIA = `${VERSION}-media`;
const TIMEOUT = 2500;
const MEDIA_HOSTS = ["media.base44.com", "static.wixstatic.com", "supabase.co"];
const ASSET_RE = /\.(js|css|woff2?|ttf|png|jpe?g|svg|webp|avif|ico)$/i;
// Le script du service worker lui-même n'est jamais mis en cache, sinon le
// navigateur ne pourrait plus jamais le mettre à jour.
const SW_SCRIPTS = ["/offline-sw.js", "/admin/sw.js"];

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

async function read(request, cacheName) {
  const cache = await caches.open(cacheName);
  return (await cache.match(request)) || null;
}

async function save(request, cacheName, response, max) {
  if (!response) return;
  if (!response.ok && response.type !== "opaque") return;
  const cache = await caches.open(cacheName);
  await cache.put(request, response.clone());
  if (!max) return;
  const keys = await cache.keys();
  if (keys.length > max) {
    await Promise.all(keys.slice(0, keys.length - max).map((key) => cache.delete(key)));
  }
}

function offlinePage() {
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hors ligne</title><body style="font-family:system-ui;padding:32px;text-align:center;color:#111"><h1 style="color:#E5242A;font-size:20px">Connexion indisponible</h1><p style="font-size:14px">Ouvrez cette page une première fois avec internet : elle restera ensuite consultable même sans réseau.</p></body>',
    { status: 503, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

async function networkFirst(request, cacheName) {
  const cached = await read(request, cacheName);
  const network = fetch(request)
    .then((response) => {
      save(request, cacheName, response);
      return response;
    })
    .catch(() => null);

  if (!cached) return (await network) || offlinePage();

  const fresh = await Promise.race([
    network,
    new Promise((resolve) => setTimeout(() => resolve(null), TIMEOUT)),
  ]);
  return fresh || cached;
}

async function cacheFirst(request, cacheName, max) {
  const cached = await read(request, cacheName);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    save(request, cacheName, response, max);
    return response;
  } catch {
    return new Response("", { status: 504 });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (SW_SCRIPTS.includes(url.pathname)) return;

  if (request.mode === "navigate") {
    if (!url.pathname.startsWith("/b/")) return;
    event.respondWith(networkFirst(request, PAGES));
    return;
  }

  if (url.origin === self.location.origin && ASSET_RE.test(url.pathname)) {
    event.respondWith(cacheFirst(request, ASSETS, 80));
    return;
  }

  // Images : uniquement les fichiers publics (Base44 historique, Wix, Supabase Storage).
  const isMedia = MEDIA_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  if (isMedia && (!url.hostname.endsWith("supabase.co") || url.pathname.includes("/storage/v1/object/public/"))) {
    event.respondWith(cacheFirst(request, MEDIA, 60));
  }
});

/* Saly Boutik — application rapide et utilisable avec une connexion faible ou coupée.
   - Fichiers de l'application (JS/CSS/polices) : servis depuis le téléphone.
   - Pages publiques (accueil, boutiques, fiches produit) : réseau d'abord, copie locale
     si le réseau est lent (plus de 3 s) ou coupé.
   - Photos (Cloudinary et anciens hébergements) : gardées sur le téléphone.
   - Données lues par l'application (/_serverFn en GET) : réseau d'abord, dernière copie
     si hors connexion. Effacées à la déconnexion. Jamais les envois (POST). */
const VERSION = "salyqr-v6";
const PAGES = `${VERSION}-pages`;
const ASSETS = `${VERSION}-assets`;
const MEDIA = `${VERSION}-media`;
const DATA = `${VERSION}-data`;
const TIMEOUT = 3000;
const MEDIA_HOSTS = [
  "res.cloudinary.com",
  "media.base44.com",
  "static.wixstatic.com",
  "images.unsplash.com",
  "supabase.co",
  "lh3.googleusercontent.com",
];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const ASSET_RE = /\.(js|css|woff2?|ttf|png|jpe?g|svg|webp|avif|ico|webmanifest)$/i;
// Pages consultables hors connexion (aucune donnée privée dans leur HTML).
const PUBLIC_PAGE = /^\/($|b\/|confidentialite|mentions-legales|login|register)/;
// Le script du service worker lui-même n'est jamais mis en cache, sinon le
// navigateur ne pourrait plus jamais le mettre à jour.
const SW_SCRIPTS = ["/offline-sw.js", "/admin/sw.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.addAll(["/"]))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
      await self.clients.claim();
    })()
  );
});

// Déconnexion : les données lues (privées) sont effacées du téléphone.
self.addEventListener("message", (event) => {
  if (event.data?.type === "logout") event.waitUntil(caches.delete(DATA));
});

async function read(request, cacheName) {
  const cache = await caches.open(cacheName);
  return (await cache.match(request, { ignoreVary: true })) || null;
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

async function offlinePage() {
  const cache = await caches.open(PAGES);
  const keys = await cache.keys();
  const shops = keys
    .map((req) => new URL(req.url).pathname)
    .filter((path) => /^\/b\/[^/]+\/?$/.test(path))
    .slice(0, 12);
  const list = shops.length
    ? `<p style="font-size:13px;color:#555;margin-top:18px">Disponibles sans connexion :</p>${shops
        .map(
          (p) =>
            `<a href="${p}" style="display:block;margin:8px auto;max-width:280px;padding:12px;border-radius:12px;background:#fff;border:1px solid #eee;color:#111;text-decoration:none;font-weight:600">${decodeURIComponent(
              p.replace(/^\/b\//, "").replace(/\/$/, "")
            ).replace(/-/g, " ")}</a>`
        )
        .join("")}`
    : "";
  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hors connexion — Saly Boutik</title><body style="margin:0;font-family:system-ui,sans-serif;padding:40px 20px;text-align:center;color:#111;background:#F8F9FA"><div style="width:52px;height:52px;border-radius:16px;background:#E5242A;margin:0 auto"></div><h1 style="font-size:20px;margin:16px 0 6px">Pas de connexion</h1><p style="font-size:14px;color:#555;max-width:320px;margin:0 auto">Cette page n'a pas encore été ouverte sur ce téléphone. Elle sera disponible hors connexion après une première visite.</p>${list}<button onclick="location.reload()" style="margin-top:20px;min-height:44px;padding:0 22px;border:0;border-radius:12px;background:#E5242A;color:#fff;font-weight:700;font-size:14px">Réessayer</button></body></html>`,
    { status: 503, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

async function networkFirst(event, cacheName, { fallback, max } = {}) {
  const { request } = event;
  const cached = await read(request, cacheName);
  const network = (async () => {
    const preloaded = request.mode === "navigate" ? await event.preloadResponse?.catch(() => null) : null;
    return preloaded || fetch(request);
  })()
    .then((response) => {
      if (response && response.ok) event.waitUntil(save(request, cacheName, response, max));
      return response;
    })
    .catch(() => null);

  if (!cached) return (await network) || (fallback ? fallback() : new Response("", { status: 504 }));

  const fresh = await Promise.race([network, new Promise((resolve) => setTimeout(() => resolve(null), TIMEOUT))]);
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
  const sameOrigin = url.origin === self.location.origin;

  if (request.mode === "navigate") {
    if (!sameOrigin || !PUBLIC_PAGE.test(url.pathname)) return;
    event.respondWith(networkFirst(event, PAGES, { fallback: offlinePage, max: 60 }));
    return;
  }

  if (sameOrigin && url.pathname.startsWith("/_serverFn/")) {
    event.respondWith(networkFirst(event, DATA, { max: 120 }));
    return;
  }

  if (sameOrigin && ASSET_RE.test(url.pathname)) {
    event.respondWith(cacheFirst(request, ASSETS, 200));
    return;
  }

  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(request, ASSETS, 200));
    return;
  }

  // Photos : uniquement des fichiers publics.
  const isMedia = MEDIA_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  if (isMedia && (!url.hostname.endsWith("supabase.co") || url.pathname.includes("/storage/v1/object/public/"))) {
    event.respondWith(cacheFirst(request, MEDIA, 300));
  }
});

/* Saly Boutik Admin — service worker limité au panel administrateur.
   Aucune page privée, aucun token et aucune donnée d'API ne sont mis en cache. */
const CACHE = "salyqr-admin-v3";
const ASSET_RE = /\.(js|css|woff2?|ttf|png|jpe?g|svg|webp|avif|ico)$/i;

const OFFLINE = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Saly Boutik Admin — hors connexion</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F8F9FA;font-family:system-ui,sans-serif;color:#111;text-align:center;padding:24px}
h1{font-size:20px;margin:16px 0 8px}p{font-size:14px;color:#6B7280;max-width:320px;margin:0 auto}
button{margin-top:20px;min-height:44px;padding:0 20px;border:0;border-radius:10px;background:#E5242A;color:#fff;font-weight:600;font-size:14px}</style>
</head><body><div><div style="width:56px;height:56px;border-radius:16px;background:#E5242A;margin:0 auto"></div>
<h1>Vous êtes hors connexion</h1><p>Le panel administrateur a besoin d'une connexion pour afficher vos données.</p>
<button onclick="location.reload()">Réessayer</button></div></body></html>`;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Le script du service worker n'est jamais mis en cache : il doit pouvoir
  // se mettre à jour, sinon une version périmée resterait active pour toujours.
  if (url.pathname === "/admin/sw.js" || url.pathname === "/offline-sw.js") return;
  // Jamais de cache pour l'API ni pour les pages privées.
  if (url.pathname.startsWith("/api/")) return;

  if (ASSET_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  event.respondWith(
    fetch(request).catch(
      () =>
        new Response(OFFLINE, {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        })
    )
  );
});

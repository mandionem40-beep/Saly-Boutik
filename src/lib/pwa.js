/**
 * Mise en place du service worker (application installable).
 * En production uniquement ; en développement on retire tout service worker et son cache.
 */
export function setupServiceWorker(path = "/offline-sw.js", options = {}) {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

  if (import.meta.env.PROD) {
    navigator.serviceWorker.register(path, options).catch(() => {});
    return;
  }

  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => registrations.forEach((registration) => registration.unregister()))
    .catch(() => {});

  if (typeof caches !== "undefined") {
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("salyqr")).map((key) => caches.delete(key))))
      .catch(() => {});
  }
}

/**
 * Active le cache hors ligne de la page commerciale :
 * une page déjà visitée reste consultable sans réseau.
 */
export function registerOfflineCache() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const register = () => {
    navigator.serviceWorker.register("/offline-sw.js").catch(() => {});
  };

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

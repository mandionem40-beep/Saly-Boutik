// Détection de l'installation de l'application sur l'appareil.
// Aucune donnée personnelle : uniquement le type d'appareil et une clé anonyme.

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches === true || window.navigator.standalone === true;
}

export function installPlatform() {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  // iPad récent : Safari se présente comme un Mac avec écran tactile.
  if (/macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1) return "ios";
  if (/android/i.test(ua)) return "android";
  return "desktop";
}

export function deviceKey() {
  try {
    const stored = window.localStorage.getItem("sb_device_key");
    if (stored) return stored;
    const key = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem("sb_device_key", key);
    return key;
  } catch {
    return "";
  }
}

// Post-auth destination, shared by the auth pages. Security-sensitive: keep the check in one place.
const AUTH_PAGES = new Set(["/login", "/register", "/forgot-password", "/reset-password", "/apres-connexion"]);

export function safeReturnTo(search) {
  if (typeof window === "undefined") return "/";
  const params = new URLSearchParams(search ?? window.location.search);
  return sanitizeReturnTo(params.get("returnTo") || params.get("from_url"));
}

export function sanitizeReturnTo(raw) {
  if (!raw || typeof window === "undefined") return "/";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    for (const p of ["access_token", "clear_access_token", "app_id", "app_base_url", "functions_version", "from_url", "returnTo"]) {
      url.searchParams.delete(p);
    }
    if (AUTH_PAGES.has(url.pathname.replace(/\/+$/, "") || "/")) return "/";
    const path = url.pathname + url.search;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
    return path;
  } catch {
    return "/";
  }
}

export function currentPath() {
  if (typeof window === "undefined") return "/";
  return sanitizeReturnTo(window.location.pathname + window.location.search);
}

export function currentUrl() {
  if (typeof window === "undefined") return "/";
  return window.location.origin + currentPath();
}

export function returnToSearch(returnTo) {
  return returnTo && returnTo !== "/" ? { returnTo } : {};
}

// ------------------------------------------------ Retour après Google (OAuth)
// La destination n'est plus passée dans l'adresse de retour (Supabase refuse
// souvent les adresses avec paramètres et renvoie alors sur l'accueil) : elle
// est gardée sur le téléphone le temps de la connexion.
const RETURN_KEY = "salyboutik:auth-return";
const FROM_APP_KEY = "salyboutik:auth-from-app";
const TTL = 15 * 60 * 1000;

export function isStandaloneDisplay() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches === true || window.navigator.standalone === true;
}

export function rememberAuthReturn(returnTo) {
  if (typeof window === "undefined") return;
  try {
    const clean = sanitizeReturnTo(returnTo);
    window.localStorage.setItem(RETURN_KEY, JSON.stringify({ to: clean, at: Date.now() }));
    if (isStandaloneDisplay()) window.localStorage.setItem(FROM_APP_KEY, String(Date.now()));
    else window.localStorage.removeItem(FROM_APP_KEY);
  } catch {
    /* stockage indisponible : retour par défaut */
  }
}

export function takeAuthReturn(remove = true) {
  if (typeof window === "undefined") return "/";
  try {
    const raw = JSON.parse(window.localStorage.getItem(RETURN_KEY) || "null");
    if (remove) window.localStorage.removeItem(RETURN_KEY);
    if (raw && Date.now() - Number(raw.at || 0) < TTL) return sanitizeReturnTo(raw.to);
  } catch {
    /* ignoré */
  }
  return "/";
}

/** La connexion a été lancée depuis l'application installée (et pas encore reprise par elle). */
export function authStartedInApp() {
  if (typeof window === "undefined") return false;
  try {
    const at = Number(window.localStorage.getItem(FROM_APP_KEY) || 0);
    return at > 0 && Date.now() - at < TTL;
  } catch {
    return false;
  }
}

export function clearAuthFromApp() {
  try {
    window.localStorage.removeItem(FROM_APP_KEY);
  } catch {
    /* ignoré */
  }
}

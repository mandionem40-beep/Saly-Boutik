import { trackEvent } from "@/lib/server-fns";

const SESSION_STORAGE_KEY = "salyqr_session";
let memorySession = "";
let lastSignature = "";
let lastAt = 0;

/** Identifiant de session anonyme, réinitialisé à la fermeture de l'onglet. */
export function sessionKey() {
  if (typeof window === "undefined") return "";
  try {
    let value = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!value) {
      value = `s_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, value);
    }
    return value;
  } catch {
    if (!memorySession) memorySession = `s_${Math.random().toString(36).slice(2)}`;
    return memorySession;
  }
}

/**
 * Envoi d'un événement analytique. Un même événement déclenché deux fois
 * en moins d'1,2 s (double clic, re-render) n'est compté qu'une fois.
 */
export function sendEvent(payload) {
  if (typeof window === "undefined") return;
  const signature = `${payload.eventType}|${payload.target || ""}|${payload.productId || ""}`;
  const now = Date.now();
  if (signature === lastSignature && now - lastAt < 1200) return;
  lastSignature = signature;
  lastAt = now;
  trackEvent({ data: { ...payload, sessionKey: sessionKey() } }).catch(() => {});
}

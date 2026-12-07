import { randomBytes } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";

/** Jeton aléatoire cryptographiquement sûr (liens d'accès, codes). */
export function secureToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}

export function clientIp(request = safeRequest()) {
  const headers = request?.headers;
  if (!headers) return "unknown";
  return (
    headers.get("x-real-ip") ||
    String(headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

function safeRequest() {
  try {
    return getRequest();
  } catch {
    return null;
  }
}

// Limiteur simple par adresse IP (mémoire de l'instance serveur). Il freine
// les robots et les abus (inscriptions, avis, statistiques) sans base dédiée.
const buckets = new Map();

export function rateLimit(key, { limit, windowMs }) {
  const ip = clientIp();
  const id = `${key}:${ip}`;
  const now = Date.now();
  const entry = buckets.get(id);
  if (!entry || entry.reset <= now) {
    buckets.set(id, { count: 1, reset: now + windowMs });
  } else {
    entry.count += 1;
    if (entry.count > limit) {
      throw Object.assign(new Error("Trop de tentatives. Réessaie dans quelques minutes."), { status: 429 });
    }
  }
  if (buckets.size > 20000) {
    for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
  }
}

/** Variante silencieuse pour les statistiques : renvoie false au lieu de lever. */
export function withinLimit(key, options) {
  try {
    rateLimit(key, options);
    return true;
  } catch {
    return false;
  }
}

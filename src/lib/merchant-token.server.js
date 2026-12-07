import { getRequest } from "@tanstack/react-start/server";

// Accès commerçant par lien personnel : le secret n'est jamais stocké en clair,
// seule son empreinte SHA-256 est conservée, et la session passe par un cookie
// HttpOnly pour ne pas laisser le token dans les URL.

export const MERCHANT_COOKIE = "saly_merchant";
export const SESSION_DAYS = 30;
export const TOKEN_DAYS = 365;

export const rows = (r) => (Array.isArray(r) ? r : r?.items || []);

export function randomToken(bytes = 32) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return btoa(String.fromCharCode(...arr))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function readCookie(request, name) {
  const header = request?.headers?.get?.("cookie") || "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

export function requestCookie(name) {
  try {
    return readCookie(getRequest(), name);
  } catch {
    return "";
  }
}

export function isExpired(date) {
  return date ? new Date(date).getTime() < Date.now() : false;
}

export function sessionCookie(secret) {
  const base = `${MERCHANT_COOKIE}=${encodeURIComponent(secret)}; Path=/; HttpOnly; Secure; SameSite=Lax`;
  if (!secret) return `${MERCHANT_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  return `${base}; Max-Age=${SESSION_DAYS * 86400}`;
}

export function requestOrigin() {
  try {
    const request = getRequest();
    if (!request?.url) return "";
    return new URL(request.url).origin;
  } catch {
    return "";
  }
}

// Commerce lié à la session du visiteur, ou null si le lien/session est
// invalide, suspendu, expiré ou révoqué. Vérifié côté serveur à chaque appel.
export async function merchantSessionBusiness(base44) {
  const secret = requestCookie(MERCHANT_COOKIE);
  if (!secret) return null;

  const session = rows(
    await base44.asServiceRole.entities.MerchantSession.filter(
      { session_hash: await sha256(secret) },
      { limit: 1 }
    )
  )[0];
  if (!session || session.revoked || isExpired(session.expires_at)) return null;

  const access = await base44.asServiceRole.entities.MerchantAccessToken.get(session.token_id).catch(() => null);
  if (!access || access.status !== "ACTIVE" || isExpired(access.expires_at)) return null;

  const business = await base44.asServiceRole.entities.Business.get(session.business_id).catch(() => null);
  if (!business) return null;

  return business;
}

import { secrets } from "base44:runtime";
import crypto from "node:crypto";
import {
  credentialsComplete,
  credentialsFromRecord,
  providerRecord,
  providerUrls,
} from "@/lib/payment-provider.server";

// PayTech : toutes les requêtes authentifiées restent côté serveur.
const REQUEST_PAYMENT_URL = "https://paytech.sn/api/payment/request-payment";

function rows(result) {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

export function paytechKeys() {
  return {
    apiKey: String(secrets.get("PAYTECH_API_KEY") || "").trim(),
    apiSecret: String(secrets.get("PAYTECH_API_SECRET") || "").trim(),
    envSecret: String(secrets.get("PAYTECH_ENV") || "").trim().toLowerCase(),
  };
}

export function normalizeEnv(value) {
  const env = String(value || "").toLowerCase();
  return env === "prod" || env === "production" ? "prod" : "test";
}

export async function loadPaymentSettings(base44) {
  const settings = rows(await base44.asServiceRole.entities.Settings.list({ limit: 1 }))[0] || null;
  return settings;
}

// Configuration effective : les identifiants enregistrés depuis l'administration
// (chiffrés en base) priment, sinon les variables d'environnement prennent le
// relais. La fiche Paramètres pilote l'activation et le mode test/production.
export async function paytechConfig(base44, settingsArg) {
  const settings = settingsArg || (await loadPaymentSettings(base44));
  const record = await providerRecord(base44, "PAYTECH");
  const credentials = credentialsFromRecord(record, "PAYTECH");
  const envSecret = String(secrets.get("PAYTECH_ENV") || "").trim().toLowerCase();
  const env = normalizeEnv(record?.env || settings?.paytech_env || envSecret || "test");
  const disabled = record?.status === "DISABLED";
  return {
    provider: "PAYTECH",
    apiKey: credentials.apiKey,
    apiSecret: credentials.apiSecret,
    env,
    enabled: settings?.payments_enabled !== false && !disabled,
    configured: credentialsComplete("PAYTECH", credentials) && !disabled,
    urls: providerUrls(record),
    settingsId: settings?.id || null,
    settingsEmail: settings?.email || "",
    settingsWhatsapp: settings?.whatsapp || "",
  };
}

export async function createPaytechCheckout(config, payload) {
  if (!config.configured) {
    throw Object.assign(new Error("Le paiement en ligne n'est pas encore configuré."), { status: 503 });
  }

  const response = await fetch(REQUEST_PAYMENT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      API_KEY: config.apiKey,
      API_SECRET: config.apiSecret,
    },
    body: JSON.stringify({
      ...payload,
      currency: "XOF",
      env: config.env,
    }),
  });

  const raw = await response.text();
  let data = {};
  try {
    data = JSON.parse(raw);
  } catch {
    data = {};
  }

  const redirectUrl = data.redirect_url || data.redirectUrl;
  if (!response.ok || Number(data.success) !== 1 || !redirectUrl) {
    const detail =
      data.message ||
      (Array.isArray(data.errors) ? data.errors.filter(Boolean).join(" · ") : "") ||
      `PayTech a refusé la demande (code ${response.status}).`;
    throw Object.assign(new Error(detail), { status: 502 });
  }

  return { token: String(data.token || ""), redirectUrl: String(redirectUrl) };
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  if (!left.length || left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

// Vérification officielle : HMAC-SHA256 sur `montant|ref_command|api_key`
// lorsque hmac_compute est présent, sinon hachage SHA256 des deux clés.
export function verifyPaytechIpn(payload, config) {
  const hmac = String(payload.hmac_compute || "").trim().toLowerCase();
  if (hmac) {
    const amount = payload.final_item_price ?? payload.item_price ?? "";
    const message = `${amount}|${payload.ref_command ?? ""}|${config.apiKey}`;
    const expected = crypto.createHmac("sha256", config.apiSecret).update(message).digest("hex");
    return { verified: safeEqual(expected, hmac), method: "hmac" };
  }

  const keyHash = String(payload.api_key_sha256 || "").trim().toLowerCase();
  const secretHash = String(payload.api_secret_sha256 || "").trim().toLowerCase();
  if (!keyHash || !secretHash) return { verified: false, method: "none" };

  const expectedKey = crypto.createHash("sha256").update(config.apiKey).digest("hex");
  const expectedSecret = crypto.createHash("sha256").update(config.apiSecret).digest("hex");
  return {
    verified: safeEqual(expectedKey, keyHash) && safeEqual(expectedSecret, secretHash),
    method: "sha256",
  };
}

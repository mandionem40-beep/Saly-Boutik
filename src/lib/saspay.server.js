import { createHmac, timingSafeEqual } from "node:crypto";
import { secrets } from "base44:runtime";
import { loadPaymentSettings } from "@/lib/paytech.server";
import {
  credentialsComplete,
  credentialsFromRecord,
  providerRecord,
  providerUrls,
} from "@/lib/payment-provider.server";

// SasPay : page de paiement hébergée (Wave, Orange Money, carte…).
// Le mode test et la production sont deux adresses différentes : chez SasPay,
// le préfixe de la clé (sk_test_ / sk_live_) ne suffit pas à éviter un vrai débit.
// La confirmation ne vient que d'un webhook signé, puis la session est relue
// auprès de l'API SasPay avant tout effet.
const PROD_BASE = "https://api.saspay.me/api/v1";
const TEST_BASE = "https://sandbox-api.saspay.me/api/v1";

// Une clé de test en PRODUCTION (ou l'inverse) est refusée : évite un vrai débit par erreur.
function keyMatchesEnv(key, env) {
  const k = String(key || "");
  if (env === "prod") return !k.startsWith("sk_test_");
  return !k.startsWith("sk_live_");
}
const WEBHOOK_TOLERANCE_S = 300;
const MIN_AMOUNT = 200;

export async function saspayConfig(base44, settingsArg) {
  const settings = settingsArg || (await loadPaymentSettings(base44));
  const record = await providerRecord(base44, "SASPAY");
  const credentials = credentialsFromRecord(record, "SASPAY");
  const disabled = record?.status === "DISABLED";
  const env = String(record?.env || secrets.get("SASPAY_ENV") || "test").toLowerCase() === "prod" ? "prod" : "test";
  return {
    provider: "SASPAY",
    apiKey: credentials.apiKey,
    webhookSecret: credentials.webhookSecret,
    env,
    baseUrl: String(secrets.get(env === "prod" ? "SASPAY_BASE_URL" : "SASPAY_TEST_BASE_URL") || "").trim() || (env === "prod" ? PROD_BASE : TEST_BASE),
    keyMismatch: !keyMatchesEnv(credentials.apiKey, env),
    enabled: settings?.payments_enabled !== false && !disabled,
    configured: credentialsComplete("SASPAY", credentials) && !disabled && keyMatchesEnv(credentials.apiKey, env),
    urls: providerUrls(record),
  };
}

async function readJson(response) {
  const raw = await response.text();
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function errorMessage(data, status) {
  const error = data?.error;
  if (error && typeof error === "object" && !error.message) {
    // Erreur de validation : { champ: ["message"] }
    const first = Object.values(error).flat()[0];
    if (first) return String(first).slice(0, 300);
  }
  return String(error?.message || data?.message || `SasPay a refusé la demande (code ${status}).`).slice(0, 300);
}

async function call(config, path, init = {}) {
  const response = await fetch(`${config.baseUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  const data = await readJson(response);
  if (!response.ok || data?.success === false) {
    throw Object.assign(new Error(errorMessage(data, response.status)), { status: 502 });
  }
  return data?.data || {};
}

const decimal = (value) => Number(value).toFixed(2);

// Message précis quand SasPay n'est pas prêt (sans jamais afficher une clé).
export function saspayProblem(config) {
  const key = String(config.apiKey || "");
  if (!key) return "Clé API SasPay manquante : collez la clé sk_test_ (TEST) ou sk_live_ (PRODUCTION).";
  if (!String(config.webhookSecret || "")) return "Secret du webhook SasPay manquant : créez le webhook dans SasPay et collez son secret de signature.";
  if (!/^sk_(test|live)_/.test(key)) return "La clé API SasPay doit commencer par sk_test_ ou sk_live_. Vérifiez que vous avez collé la clé secrète (et non la clé publique).";
  if (config.keyMismatch) {
    return config.env === "prod"
      ? "Clé de test (sk_test_) en PRODUCTION : collez la clé sk_live_ ou repassez en TEST."
      : "Clé live (sk_live_) en TEST : passez l'environnement en PRODUCTION ou collez la clé sk_test_.";
  }
  return "";
}

export async function createSaspayCheckout(config, options) {
  if (config.keyMismatch) {
    throw Object.assign(
      new Error(config.env === "prod"
        ? "Clé de test (sk_test_) utilisée en PRODUCTION : mettez la clé sk_live_."
        : "Clé live (sk_live_) utilisée en TEST : mettez la clé sk_test_ ou passez en PRODUCTION."),
      { status: 400 }
    );
  }
  if (!config.configured) {
    throw Object.assign(new Error("Le paiement SasPay n'est pas encore configuré."), { status: 503 });
  }
  const amount = Number(options.amount);
  if (!Number.isFinite(amount) || amount < MIN_AMOUNT) {
    throw Object.assign(new Error(`SasPay n'accepte pas de paiement inférieur à ${MIN_AMOUNT} FCFA.`), { status: 400 });
  }
  const customer = options.customer || {};
  const email = String(customer.email || "").trim();
  if (!email) {
    throw Object.assign(new Error("Une adresse email est nécessaire pour payer avec SasPay."), { status: 400 });
  }

  const metadata = {};
  Object.entries(options.customData || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) metadata[key] = String(value).slice(0, 255);
  });

  const session = await call(config, "/checkout-sessions/", {
    method: "POST",
    body: JSON.stringify({
      amount: decimal(amount),
      currency: "XOF",
      country: String(customer.countryCode || "SN").toUpperCase().slice(0, 2),
      description: String(options.description || "Commande Saly Boutik").slice(0, 200),
      customer_name: String(customer.name || "Client Saly Boutik").slice(0, 120),
      customer_email: email,
      return_url: options.successUrl,
      metadata,
    }),
  });

  const id = String(session.id || "").trim();
  const url = String(session.checkout_url || "").trim();
  if (!id || !url) {
    throw Object.assign(new Error("SasPay n'a pas fourni de lien de paiement."), { status: 502 });
  }
  return { token: id, redirectUrl: url };
}

// Relecture d'une session : PAID + SUCCESS est la seule preuve de paiement.
export async function getSaspaySession(config, sessionId) {
  const data = await call(config, `/checkout-sessions/${encodeURIComponent(sessionId)}/status/`);
  return {
    id: String(data.id || sessionId),
    status: String(data.status || "").toUpperCase(),
    transactionId: String(data.transaction_id || ""),
    transactionStatus: String(data.transaction_status || "").toUpperCase(),
    reference: String(data.transaction_reference || ""),
  };
}

// Vérification d'un paiement (source de vérité) : seul SUCCESS autorise la livraison.
export async function verifySaspayPayment(config, paymentId) {
  const data = await call(config, `/payments/${encodeURIComponent(paymentId)}/verify/`);
  return {
    id: String(data.id || paymentId),
    status: String(data.status || "").toUpperCase(),
    amount: Number(data.amount),
    netAmount: Number(data.net_amount),
    charged: Number(data.charged),
    currency: String(data.currency || "").toUpperCase(),
  };
}

export async function cancelSaspaySession(config, sessionId) {
  return call(config, `/checkout-sessions/${encodeURIComponent(sessionId)}/cancel/`, { method: "POST" });
}

// Test des clés : une session de 200 FCFA est créée puis annulée. Rien n'est débité.
export async function checkSaspayKeys(config, origin) {
  const session = await createSaspayCheckout(config, {
    amount: MIN_AMOUNT,
    description: "Test de connexion Saly Boutik",
    successUrl: `${origin}/admin/parametres`,
    customData: { test: "true" },
    customer: { email: "test@salyboutik.com", name: "Test Saly Boutik", countryCode: "SN" },
  });
  await cancelSaspaySession(config, session.token).catch(() => null);
  return session;
}

// Signature : HMAC-SHA256 (hex) de « horodatage.corps brut », clé = secret du webhook.
// Un webhook de plus de 5 minutes est refusé (pas de rejeu possible).
export function verifySaspaySignature(rawBody, signature, timestamp, secret) {
  const received = String(signature || "").trim().toLowerCase();
  const ts = Number(timestamp);
  if (!received || !secret || !Number.isFinite(ts)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - ts) > WEBHOOK_TOLERANCE_S) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

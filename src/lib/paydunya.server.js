import { secrets } from "base44:runtime";
import { loadPaymentSettings } from "@/lib/paytech.server";
import {
  credentialsComplete,
  credentialsFromRecord,
  providerRecord,
  providerUrls,
} from "@/lib/payment-provider.server";

// PayDunya : les factures sont créées et vérifiées uniquement côté serveur.
// Aucune clé ne quitte jamais le serveur, et aucun retour navigateur ne
// vaut preuve de paiement.
const PROD_BASE = "https://app.paydunya.com/api/v1";
const TEST_BASE = "https://app.paydunya.com/sandbox-api/v1";
const PROD_CHECKOUT = "https://app.paydunya.com/checkout/invoice";
const TEST_CHECKOUT = "https://app.paydunya.com/sandbox-checkout/invoice";

export function paydunyaKeys() {
  return {
    masterKey: String(secrets.get("PAYDUNYA_MASTER_KEY") || "").trim(),
    privateKey: String(secrets.get("PAYDUNYA_PRIVATE_KEY") || "").trim(),
    token: String(secrets.get("PAYDUNYA_TOKEN") || "").trim(),
    envSecret: String(secrets.get("PAYDUNYA_ENV") || "").trim().toLowerCase(),
  };
}

export function normalizePaydunyaEnv(value) {
  const env = String(value || "").toLowerCase();
  return env === "prod" || env === "production" ? "prod" : "test";
}

// Identifiants enregistrés depuis l'administration (chiffrés) sinon variables
// d'environnement ; la fiche Paramètres pilote le mode test/production.
export async function paydunyaConfig(base44, settingsArg) {
  const settings = settingsArg || (await loadPaymentSettings(base44));
  const record = await providerRecord(base44, "PAYDUNYA");
  const credentials = credentialsFromRecord(record, "PAYDUNYA");
  const envSecret = String(secrets.get("PAYDUNYA_ENV") || "").trim().toLowerCase();
  const env = normalizePaydunyaEnv(record?.env || settings?.paydunya_env || envSecret || "test");
  const disabled = record?.status === "DISABLED";
  return {
    provider: "PAYDUNYA",
    masterKey: credentials.masterKey,
    privateKey: credentials.privateKey,
    token: credentials.token,
    env,
    baseUrl: env === "prod" ? PROD_BASE : TEST_BASE,
    checkoutBase: env === "prod" ? PROD_CHECKOUT : TEST_CHECKOUT,
    enabled: settings?.payments_enabled !== false && !disabled,
    configured: credentialsComplete("PAYDUNYA", credentials) && !disabled,
    urls: providerUrls(record),
  };
}

function authHeaders(config) {
  return {
    "Content-Type": "application/json",
    "PAYDUNYA-MASTER-KEY": config.masterKey,
    "PAYDUNYA-PRIVATE-KEY": config.privateKey,
    "PAYDUNYA-TOKEN": config.token,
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

export async function createPaydunyaCheckout(config, options) {
  if (!config.configured) {
    throw Object.assign(new Error("Le paiement PayDunya n'est pas encore configuré."), { status: 503 });
  }

  const body = {
    invoice: {
      total_amount: Number(options.amount),
      description: String(options.description || "Commande Saly Boutik").slice(0, 200),
    },
    store: {
      name: "Saly Boutik",
      website_url: String(options.websiteUrl || ""),
    },
    custom_data: options.customData || {},
    actions: {
      cancel_url: options.cancelUrl,
      return_url: options.successUrl,
      callback_url: options.ipnUrl,
    },
  };

  const response = await fetch(`${config.baseUrl}/checkout-invoice/create`, {
    method: "POST",
    headers: authHeaders(config),
    body: JSON.stringify(body),
  });
  const data = await readJson(response);
  const token = String(data.token || "").trim();

  if (!response.ok || String(data.response_code) !== "00" || !token) {
    const detail =
      data.response_text ||
      data.description ||
      `PayDunya a refusé la demande (code ${response.status}).`;
    throw Object.assign(new Error(String(detail)), { status: 502 });
  }

  return { token, redirectUrl: `${config.checkoutBase}/${token}` };
}

// Confirmation authentifiée auprès de PayDunya : c'est la seule source de
// vérité acceptée pour une notification de paiement.
export async function confirmPaydunyaInvoice(config, token) {
  const response = await fetch(
    `${config.baseUrl}/checkout-invoice/confirm/${encodeURIComponent(token)}`,
    { headers: authHeaders(config) }
  );
  const data = await readJson(response);
  return {
    ok: response.ok && String(data.response_code) === "00",
    status: String(data.status || "").toLowerCase(),
    amount: Number(data.total_amount || 0),
    customer: data.customer || {},
    customData: data.custom_data || null,
    raw: data,
  };
}

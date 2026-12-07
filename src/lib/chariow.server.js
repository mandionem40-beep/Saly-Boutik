import { createHmac, timingSafeEqual } from "node:crypto";
import { secrets } from "base44:runtime";
import { loadPaymentSettings } from "@/lib/paytech.server";
import {
  credentialsComplete,
  credentialsFromRecord,
  providerRecord,
  providerUrls,
} from "@/lib/payment-provider.server";

// Chariow : la page de paiement est hébergée par Chariow (Mobile Money, carte).
// Chaque forfait Saly Boutik est relié à un produit Chariow au même prix
// (champ « Produit Chariow » dans Admin → Offres). La confirmation ne vient
// que d'un Pulse signé, re-vérifié auprès de l'API Chariow.
const API_BASE = "https://api.chariow.com/v1";

export async function chariowConfig(base44, settingsArg) {
  const settings = settingsArg || (await loadPaymentSettings(base44));
  const record = await providerRecord(base44, "CHARIOW");
  const credentials = credentialsFromRecord(record, "CHARIOW");
  const disabled = record?.status === "DISABLED";
  const env = String(record?.env || secrets.get("CHARIOW_ENV") || "test").toLowerCase() === "prod" ? "prod" : "test";
  return {
    provider: "CHARIOW",
    apiKey: credentials.apiKey,
    pulseSecret: credentials.pulseSecret,
    env,
    enabled: settings?.payments_enabled !== false && !disabled,
    configured: credentialsComplete("CHARIOW", credentials) && !disabled,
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
  const errors = data?.errors && typeof data.errors === "object" ? Object.values(data.errors).flat() : [];
  return String(data?.message || errors[0] || `Chariow a refusé la demande (code ${status}).`).slice(0, 300);
}

async function call(config, path, init = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  const data = await readJson(response);
  if (!response.ok) throw Object.assign(new Error(errorMessage(data, response.status)), { status: 502 });
  return data;
}

function splitName(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first: "Client", last: "Saly Boutik" };
  if (parts.length === 1) return { first: parts[0].slice(0, 50), last: parts[0].slice(0, 50) };
  return { first: parts[0].slice(0, 50), last: parts.slice(1).join(" ").slice(0, 50) };
}

function phoneDigits(value, countryCode) {
  let digits = String(value || "").replace(/\D/g, "");
  const prefixes = { SN: "221", CI: "225", ML: "223", BJ: "229" };
  const prefix = prefixes[countryCode];
  if (prefix && digits.startsWith(prefix) && digits.length > prefix.length + 7) digits = digits.slice(prefix.length);
  return digits;
}

export async function createChariowCheckout(config, options) {
  if (!config.configured) {
    throw Object.assign(new Error("Le paiement Chariow n'est pas encore configuré."), { status: 503 });
  }
  const productId = String(options.chariowProductId || "").trim();
  if (!productId) {
    throw Object.assign(
      new Error("Ce paiement n'est relié à aucun produit Chariow (Admin → Offres → Produit Chariow)."),
      { status: 400 }
    );
  }
  const customer = options.customer || {};
  const email = String(customer.email || "").trim();
  if (!email) {
    throw Object.assign(new Error("Une adresse email est nécessaire pour payer avec Chariow."), { status: 400 });
  }
  const country = String(customer.countryCode || "SN").toUpperCase();
  const number = phoneDigits(customer.phone, country);
  if (!number) {
    throw Object.assign(new Error("Un numéro de téléphone est nécessaire pour payer avec Chariow."), { status: 400 });
  }
  const name = splitName(customer.name);

  const metadata = {};
  Object.entries(options.customData || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && Object.keys(metadata).length < 10) {
      metadata[key] = String(value).slice(0, 255);
    }
  });

  const data = await call(config, "/checkout", {
    method: "POST",
    body: JSON.stringify({
      product_id: productId,
      email,
      first_name: name.first,
      last_name: name.last,
      phone: { number, country_code: country },
      redirect_url: options.successUrl,
      custom_metadata: metadata,
    }),
  });

  const payload = data?.data || {};
  const saleId = String(payload.purchase?.id || "").trim();
  const checkoutUrl = String(payload.payment?.checkout_url || "").trim();
  if (payload.step === "payment" && checkoutUrl) return { token: saleId, redirectUrl: checkoutUrl };
  if (payload.step === "completed") return { token: saleId, redirectUrl: options.successUrl, completed: true };
  throw Object.assign(new Error(String(payload.message || "Chariow n'a pas fourni de lien de paiement.")), {
    status: 502,
  });
}

// Test des clés : lecture de la boutique, sans aucune vente créée.
export async function checkChariowStore(config) {
  const data = await call(config, "/store");
  return { name: String(data?.data?.name || "").trim() };
}

export async function getChariowSale(config, saleId) {
  const data = await call(config, `/sales/${encodeURIComponent(saleId)}`);
  const sale = data?.data || {};
  return {
    id: String(sale.id || saleId),
    status: String(sale.status || "").toLowerCase(),
    paymentStatus: String(sale.payment?.status || "").toLowerCase(),
    amount: Number(sale.amount?.value || 0),
    currency: String(sale.amount?.currency || "").toUpperCase(),
  };
}

// Signature Pulse : « sha256=<hex> » = HMAC-SHA256 du corps brut avec le secret whsec_.
export function verifyPulseSignature(rawBody, header, secret) {
  const received = String(header || "").trim();
  if (!received || !secret) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

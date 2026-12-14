import { createPaytechCheckout, loadPaymentSettings, paytechConfig } from "@/lib/paytech.server";
import { createPaydunyaCheckout, paydunyaConfig } from "@/lib/paydunya.server";
import { chariowConfig, createChariowCheckout } from "@/lib/chariow.server";
import { createSaspayCheckout, saspayConfig } from "@/lib/saspay.server";

// Passerelle unique : le fournisseur actif est choisi dans les Paramètres
// (PayTech, PayDunya, Chariow ou SasPay). Tout le reste de l'application passe par ici, donc
// ajouter les clés suffit à faire fonctionner le paiement partout.
export const PROVIDER_LABELS = {
  PAYTECH: "PayTech",
  PAYDUNYA: "PayDunya",
  CHARIOW: "Chariow",
  SASPAY: "SasPay",
  MANUAL: "Paiement manuel",
};

export const ONLINE_PROVIDERS = ["PAYTECH", "PAYDUNYA", "CHARIOW", "SASPAY"];

const IPN_PATHS = { PAYTECH: "paytech/ipn", PAYDUNYA: "paydunya/ipn", CHARIOW: "chariow/pulse", SASPAY: "saspay/webhook" };

// Colonne de la fiche Paramètres qui mémorise l'environnement du fournisseur.
export function envSettingKey(provider) {
  const id = normalizeProvider(provider);
  if (id === "PAYDUNYA") return "paydunya_env";
  if (id === "PAYTECH") return "paytech_env";
  return null;
}

export function normalizeProvider(value) {
  const provider = String(value || "").toUpperCase();
  return ONLINE_PROVIDERS.includes(provider) ? provider : "PAYTECH";
}

export function providerLabel(value) {
  return PROVIDER_LABELS[String(value || "").toUpperCase()] || "Paiement en ligne";
}

export function ipnUrlFor(provider, origin) {
  return `${origin}/api/${IPN_PATHS[normalizeProvider(provider)]}`;
}

export async function paymentConfig(base44) {
  const settings = await loadPaymentSettings(base44);
  const provider = normalizeProvider(settings?.payment_provider);
  const [paytech, paydunya, chariow, saspay] = await Promise.all([
    paytechConfig(base44, settings),
    paydunyaConfig(base44, settings),
    chariowConfig(base44, settings),
    saspayConfig(base44, settings),
  ]);
  const active = { PAYTECH: paytech, PAYDUNYA: paydunya, CHARIOW: chariow, SASPAY: saspay }[provider];

  return {
    provider,
    providerLabel: PROVIDER_LABELS[provider],
    enabled: settings?.payments_enabled !== false && active.enabled !== false,
    configured: active.configured,
    env: active.env,
    urls: active.urls || { ipn: "", success: "", cancel: "" },
    paytech,
    paydunya,
    chariow,
    saspay,
    settingsId: settings?.id || null,
    settingsEmail: settings?.email || "",
    settingsWhatsapp: settings?.whatsapp || "",
  };
}

// URL de retour : celle personnalisée par l'administrateur, sinon automatique.
// Le numéro de commande est ajouté pour retrouver le paiement côté client.
export function resolvePaymentUrls(config, origin, orderNumber = "") {
  const urls = config?.urls || {};
  const withOrder = (custom, fallback) => {
    const value = String(custom || "").trim();
    if (!value) return fallback;
    if (!orderNumber) return value;
    const suffix = `commande=${encodeURIComponent(orderNumber)}`;
    return value.includes("?") ? `${value}&${suffix}` : `${value}?${suffix}`;
  };
  return {
    ipnUrl: String(urls.ipn || "").trim() || ipnUrlFor(config.provider, origin),
    successUrl: withOrder(
      urls.success,
      `${origin}/paiement/merci?commande=${encodeURIComponent(orderNumber)}`
    ),
    cancelUrl: withOrder(
      urls.cancel,
      `${origin}/paiement/annule?commande=${encodeURIComponent(orderNumber)}`
    ),
  };
}

// Crée un lien de paiement chez le fournisseur actif.
export async function createPaymentCheckout(config, options) {
  if (!config.configured) {
    throw Object.assign(new Error("Le paiement en ligne n'est pas encore configuré."), { status: 503 });
  }

  if (config.provider === "SASPAY") {
    const checkout = await createSaspayCheckout(config.saspay, options);
    return { provider: "SASPAY", env: config.env, token: checkout.token, redirectUrl: checkout.redirectUrl };
  }

  if (config.provider === "CHARIOW") {
    const checkout = await createChariowCheckout(config.chariow, options);
    return { provider: "CHARIOW", env: config.env, token: checkout.token, redirectUrl: checkout.redirectUrl };
  }

  if (config.provider === "PAYDUNYA") {
    const checkout = await createPaydunyaCheckout(config.paydunya, options);
    return { provider: "PAYDUNYA", env: config.env, token: checkout.token, redirectUrl: checkout.redirectUrl };
  }

  const checkout = await createPaytechCheckout(config.paytech, {
    item_name: options.description,
    item_price: options.amount,
    ref_command: options.orderNumber,
    command_name: options.description,
    ipn_url: options.ipnUrl,
    success_url: options.successUrl,
    cancel_url: options.cancelUrl,
    custom_field: Buffer.from(JSON.stringify(options.customData || {})).toString("base64"),
    ...(options.targetPayment ? { target_payment: options.targetPayment } : {}),
  });
  return { provider: "PAYTECH", env: config.env, token: checkout.token, redirectUrl: checkout.redirectUrl };
}

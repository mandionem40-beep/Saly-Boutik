import { createPaytechCheckout, loadPaymentSettings, paytechConfig } from "@/lib/paytech.server";
import { createPaydunyaCheckout, paydunyaConfig } from "@/lib/paydunya.server";

// Passerelle unique : le fournisseur actif est choisi dans les Paramètres
// (PayTech ou PayDunya). Tout le reste de l'application passe par ici, donc
// ajouter les clés suffit à faire fonctionner le paiement partout.
export const PROVIDER_LABELS = {
  PAYTECH: "PayTech",
  PAYDUNYA: "PayDunya",
  MANUAL: "Paiement manuel",
};

export const ONLINE_PROVIDERS = ["PAYTECH", "PAYDUNYA"];

export function normalizeProvider(value) {
  const provider = String(value || "").toUpperCase();
  return ONLINE_PROVIDERS.includes(provider) ? provider : "PAYTECH";
}

export function providerLabel(value) {
  return PROVIDER_LABELS[String(value || "").toUpperCase()] || "Paiement en ligne";
}

export function ipnUrlFor(provider, origin) {
  return `${origin}/api/${normalizeProvider(provider) === "PAYDUNYA" ? "paydunya" : "paytech"}/ipn`;
}

export async function paymentConfig(base44) {
  const settings = await loadPaymentSettings(base44);
  const provider = normalizeProvider(settings?.payment_provider);
  const [paytech, paydunya] = await Promise.all([
    paytechConfig(base44, settings),
    paydunyaConfig(base44, settings),
  ]);
  const active = provider === "PAYDUNYA" ? paydunya : paytech;

  return {
    provider,
    providerLabel: PROVIDER_LABELS[provider],
    enabled: settings?.payments_enabled !== false && active.enabled !== false,
    configured: active.configured,
    env: active.env,
    urls: active.urls || { ipn: "", success: "", cancel: "" },
    paytech,
    paydunya,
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

// Livraison offerte : réglée par le commerçant, affichée sur la vitrine, les
// fiches produit et le panier, et reprise dans le message WhatsApp.
// Deux conditions possibles (cumulables) :
//  - à partir d'un nombre de produits achetés (2 par défaut) ;
//  - si le client paie avant la commande (paiement à l'avance).
// Frais de livraison (facultatif) : montant payé quand l'offre ne s'applique pas.

import { formatMoney } from "@/lib/currencies";

export const DEFAULT_DELIVERY_OFFER = {
  enabled: false,
  min_items_enabled: true,
  min_items: 2,
  prepaid_enabled: false,
  note: "",
  fee: 0,
};

/** Réglage propre, quelle que soit la valeur enregistrée. */
export function normalizeDeliveryOffer(raw) {
  const value = raw && typeof raw === "object" ? raw : {};
  const minItems = Math.min(20, Math.max(2, Math.round(Number(value.min_items) || DEFAULT_DELIVERY_OFFER.min_items)));
  const offer = {
    enabled: value.enabled === true,
    min_items_enabled: value.min_items_enabled !== false,
    min_items: minItems,
    prepaid_enabled: value.prepaid_enabled === true,
    note: String(value.note || "").replace(/\s+/g, " ").trim().slice(0, 120),
    fee: Math.min(10_000_000, Math.max(0, Math.round(Number(value.fee) || 0))),
  };
  if (!offer.min_items_enabled && !offer.prepaid_enabled) offer.enabled = false;
  return offer;
}

export function deliveryOfferActive(raw) {
  return normalizeDeliveryOffer(raw).enabled;
}

/** Conditions lisibles, ex. ["Dès 2 produits achetés", "Si vous payez avant la commande"]. */
export function deliveryConditions(raw) {
  const offer = normalizeDeliveryOffer(raw);
  if (!offer.enabled) return [];
  const list = [];
  if (offer.min_items_enabled) list.push(`Dès ${offer.min_items} produits achetés`);
  if (offer.prepaid_enabled) list.push("Si vous payez avant la commande");
  return list;
}

/** Phrase courte pour les bandeaux : « Livraison offerte dès 2 produits ou en payant à l'avance ». */
export function deliveryHeadline(raw) {
  const offer = normalizeDeliveryOffer(raw);
  if (!offer.enabled) return "";
  const parts = [];
  if (offer.min_items_enabled) parts.push(`dès ${offer.min_items} produits`);
  if (offer.prepaid_enabled) parts.push("en payant avant la commande");
  return `Livraison offerte ${parts.join(" ou ")}`;
}

/** « Sinon livraison : 1 500 FCFA » (vide si aucun frais n'est indiqué). */
export function deliveryFeeText(raw, currency) {
  const offer = normalizeDeliveryOffer(raw);
  if (!offer.fee) return "";
  return `${offer.enabled ? "Sinon livraison" : "Livraison"} : ${formatMoney(offer.fee, currency)}`;
}

/**
 * État du panier : livraison offerte ou non, produits manquants, et frais à
 * ajouter au total (0 si offerte ou si le commerçant n'a pas indiqué de frais).
 */
export function cartDeliveryStatus(raw, count, prepaid = false) {
  const offer = normalizeDeliveryOffer(raw);
  const byItems = offer.enabled && offer.min_items_enabled && count >= offer.min_items;
  const byPrepaid = offer.enabled && offer.prepaid_enabled && prepaid;
  const free = byItems || byPrepaid;
  const remaining = offer.enabled && offer.min_items_enabled ? Math.max(0, offer.min_items - count) : 0;
  return {
    active: offer.enabled || offer.fee > 0,
    offer: offer.enabled,
    free,
    remaining,
    fee: offer.fee,
    cost: free ? 0 : offer.fee,
    reason: byItems ? `${offer.min_items} produits ou plus` : byPrepaid ? "paiement avant la commande" : "",
  };
}

/** Lignes ajoutées au message WhatsApp du panier (livraison et total final). */
export function deliveryMessageLines(raw, count, prepaid = false, { currency, total = 0 } = {}) {
  const status = cartDeliveryStatus(raw, count, prepaid);
  if (!status.active) return [];
  const lines = [];
  if (prepaid && status.offer) lines.push("💳 *Paiement :* je paie avant la commande");
  if (status.free) lines.push(`🚚 *Livraison offerte* (${status.reason})`);
  else if (status.fee) {
    lines.push(`🚚 *Livraison :* ${formatMoney(status.fee, currency)}`);
    lines.push(`✅ *TOTAL AVEC LIVRAISON : ${formatMoney((Number(total) || 0) + status.fee, currency)}*`);
  }
  return lines;
}

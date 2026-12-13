// Livraison offerte : réglée par le commerçant, affichée sur la vitrine, les
// fiches produit et le panier, et reprise dans le message WhatsApp.
// Deux conditions possibles (cumulables) :
//  - à partir d'un nombre de produits achetés (2 par défaut) ;
//  - si le client paie avant la commande (paiement à l'avance).

export const DEFAULT_DELIVERY_OFFER = {
  enabled: false,
  min_items_enabled: true,
  min_items: 2,
  prepaid_enabled: false,
  note: "",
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

/** État du panier vis-à-vis de l'offre. */
export function cartDeliveryStatus(raw, count, prepaid = false) {
  const offer = normalizeDeliveryOffer(raw);
  if (!offer.enabled) return { active: false, free: false, remaining: 0, reason: "" };
  const byItems = offer.min_items_enabled && count >= offer.min_items;
  const byPrepaid = offer.prepaid_enabled && prepaid;
  const remaining = offer.min_items_enabled ? Math.max(0, offer.min_items - count) : 0;
  return {
    active: true,
    free: byItems || byPrepaid,
    remaining,
    reason: byItems ? `${offer.min_items} produits ou plus` : byPrepaid ? "paiement avant la commande" : "",
  };
}

/** Ligne ajoutée au message WhatsApp du panier. */
export function deliveryMessageLines(raw, count, prepaid = false) {
  const status = cartDeliveryStatus(raw, count, prepaid);
  if (!status.active) return [];
  const lines = [];
  if (prepaid) lines.push("💳 *Paiement :* je paie avant la commande");
  if (status.free) lines.push(`🚚 *Livraison offerte* (${status.reason})`);
  return lines;
}

// Badges de confiance : livraison rapide, paiement à la livraison, produits
// authentiques… Le commerçant les active d'un geste (texte modifiable) ; ils
// s'affichent sur la vitrine, les fiches produit et le panier.

export const TRUST_PRESETS = [
  { key: "fast_delivery", icon: "zap", title: "Livraison en 24 h", sub: "Rapide et suivie" },
  { key: "cash_on_delivery", icon: "banknote", title: "Paiement à la livraison", sub: "Vous payez à la réception" },
  { key: "authentic", icon: "badge", title: "Produits authentiques", sub: "Garantis d'origine" },
  { key: "advice", icon: "chat", title: "Conseil gratuit", sub: "Sur WhatsApp", action: "whatsapp" },
  { key: "returns", icon: "return", title: "Retour sous 7 jours", sub: "Produit non ouvert" },
  { key: "secure", icon: "shield", title: "Commande sécurisée", sub: "Confirmée avec vous" },
  { key: "natural", icon: "leaf", title: "Ingrédients naturels", sub: "Formules soignées" },
  { key: "gift", icon: "gift", title: "Emballage soigné", sub: "Prêt à offrir" },
];

export const MAX_TRUST_BADGES = 4;

const PRESET_BY_KEY = new Map(TRUST_PRESETS.map((preset) => [preset.key, preset]));

const cleanText = (value, max) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Liste propre et ordonnée : seulement des badges connus, 4 au maximum,
 * textes courts. Une valeur vide ou invalide donne une liste vide.
 */
export function normalizeTrustBadges(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const seen = new Set();
  const out = [];
  list.forEach((item) => {
    const key = typeof item === "string" ? item : item?.key;
    const preset = PRESET_BY_KEY.get(key);
    if (!preset || seen.has(key) || out.length >= MAX_TRUST_BADGES) return;
    seen.add(key);
    out.push({
      key,
      icon: preset.icon,
      action: preset.action || "",
      title: cleanText(item?.title, 32) || preset.title,
      sub: cleanText(item?.sub, 40) || preset.sub,
    });
  });
  return out;
}

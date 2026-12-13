// Messages WhatsApp de commande : une seule source pour le produit consulté et
// pour le panier. Le message contient toujours le produit exact (nom, prix,
// quantité, variantes), sa photo publique et les liens directs — jamais un
// produit générique ni un lien temporaire.
import { currencyCode, formatMoney } from "@/lib/currencies";
import { optimizedImage } from "@/lib/image-url";
import { deliveryMessageLines } from "@/lib/delivery-offer";

const SEP = "━━━━━━━━━━━━━━";
const MAX_CART_ITEMS = 12;

/** Adresse absolue et stable (les liens WhatsApp doivent être complets). */
export function absoluteUrl(value, origin) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^(https?:)?\/\//i.test(raw)) return raw;
  const base =
    String(origin || "").replace(/\/$/, "") ||
    (typeof window !== "undefined" ? window.location.origin : "");
  if (!base) return raw;
  return `${base}${raw.startsWith("/") ? "" : "/"}${raw}`;
}

export function productUrlOf(business, product) {
  if (!business?.slug || !product?.id) return "";
  return absoluteUrl(`/b/${business.slug}/p/${product.id}`, business.origin);
}

export function shopUrlOf(business) {
  if (!business?.slug) return "";
  return absoluteUrl(`/b/${business.slug}`, business.origin);
}

/**
 * Photo publique et stable : adresse directe du service d'images (aucune
 * redirection, aucune authentification), lisible par WhatsApp et les robots
 * de prévisualisation.
 */
export function productPhotoUrl(business, product) {
  const src = product?.image || (Array.isArray(product?.images) ? product.images[0] : "");
  return absoluteUrl(optimizedImage(src), business?.origin);
}

const DETAIL_ICONS = [
  { match: /pointure/i, icon: "👟" },
  { match: /taille/i, icon: "📏" },
  { match: /couleur/i, icon: "🎨" },
  { match: /mod[eè]le|variante/i, icon: "🏷️" },
  { match: /mati[eè]re|tissu/i, icon: "🧵" },
];

const detailIcon = (label) =>
  DETAIL_ICONS.find((entry) => entry.match.test(String(label || "")))?.icon || "•";

function variantLines(details) {
  return (details || [])
    .filter((detail) => detail && detail.value)
    .map((detail) => `${detailIcon(detail.label)} *${String(detail.label).trim()} :* ${String(detail.value).trim()}`);
}

function shortText(value, max = 160) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/**
 * Message de commande d'un produit précis.
 * `quantity` est la quantité choisie sur la fiche produit.
 */
export function productOrderMessage({
  business,
  product,
  quantity = 1,
  note = "",
  options = null,
  customization = "",
  variantPrice = null,
}) {
  const currency = currencyCode(business?.currency);
  const qty = Math.min(99, Math.max(1, Number(quantity) || 1));
  // Number(null) vaut 0 : sans prix de variante, on garde le prix du produit.
  const hasVariantPrice = variantPrice !== null && variantPrice !== undefined && variantPrice !== "";
  const price = hasVariantPrice && Number.isFinite(Number(variantPrice)) ? Number(variantPrice) : Number(product?.price);
  const hasPrice = !product?.on_quote && Number.isFinite(price) && price >= 0;
  const oldPrice = Number(product?.old_price);
  const promo = hasPrice && Number.isFinite(oldPrice) && oldPrice > price;
  const link = productUrlOf(business, product);
  const shop = shopUrlOf(business);

  // Message d'accueil personnalisé du commerçant, s'il en a défini un.
  // Les informations produit sont ajoutées en dessous dans tous les cas.
  const template = String(business?.whatsapp_message || "").trim();
  const intro = template
    ? template
        .replace(/\{produit\}/g, product?.name || "")
        .replace(/\{prix\}/g, hasPrice ? formatMoney(price, currency) : "sur devis")
        .replace(/\{lien\}/g, link)
    : "Bonjour, je souhaite commander ce produit :";

  const rows = [];
  if (!template.includes("{produit}")) rows.push(`📦 *Produit :* ${product?.name || ""}`);

  // Variantes réellement choisies par le client : jamais de commande sans elles.
  Object.entries(options || {})
    .filter(([, value]) => value)
    .forEach(([label, value]) => {
      rows.push(`${detailIcon(label)} *${String(label).trim()} :* ${String(value).trim()}`);
    });
  if (String(customization || "").trim()) {
    rows.push(`✍️ *Personnalisation :* ${shortText(customization, 300)}`);
  }

  if (promo) {
    rows.push(
      `🏷️ *Promotion :* -${Math.round(((oldPrice - price) / oldPrice) * 100)} % (au lieu de ${formatMoney(oldPrice, currency)})`
    );
  }
  if (!template.includes("{prix}")) {
    rows.push(`💰 *Prix :* ${hasPrice ? formatMoney(price, currency) : "Sur devis"}`);
  }
  rows.push(`🔢 *Quantité :* ${qty}`);
  if (hasPrice && qty > 1) rows.push(`🧾 *Sous-total :* ${formatMoney(price * qty, currency)}`);
  rows.push(...variantLines(product?.details));

  const description = shortText(product?.description);
  if (description) rows.push("", `📝 *Description :* ${description}`);

  if (business?.name) rows.push("", `🏪 *Boutique :* ${business.name}`);
  if (String(note || "").trim()) rows.push("", `📝 *Précisions :* ${shortText(note, 300)}`);
  // Un seul lien dans tout le message : WhatsApp en affiche l'aperçu (photo du produit).
  const single = link || shop;
  if (single && !template.includes("{lien}")) rows.push("", `🔗 *${link ? "Voir le produit" : "Voir la boutique"} :*`, single);

  return [
    "🛍️ *NOUVELLE DEMANDE DE COMMANDE*",
    "",
    intro,
    "",
    rows.join("\n"),
    "",
    "Merci de me confirmer la disponibilité.",
  ].join("\n");
}

const cartLineTotal = (line) => (Number(line?.price) || 0) * (Number(line?.quantity) || 0);

/**
 * Message de commande du panier : chaque ligne reprend le produit réel du
 * panier, ses variantes, son prix, sa photo et sa fiche.
 */
export function cartOrderMessage({ business, lines, note = "", total, prepaid = false }) {
  const currency = currencyCode(business?.currency);
  const items = (Array.isArray(lines) ? lines : []).slice(0, MAX_CART_ITEMS);
  const blocks = items.map((line, index) => {
    const qty = Number(line.quantity) || 0;
    const unit = Number(line.price) || 0;
    const rows = [`📦 *PRODUIT ${index + 1} : ${line.name || "Produit"}*`, `• Quantité : ${qty}`];
    Object.entries(line.options || {})
      .filter(([, value]) => value)
      .forEach(([label, value]) => rows.push(`• ${String(label).trim()} : ${String(value).trim()}`));
    (line.details || [])
      .filter((detail) => detail && detail.value)
      .forEach((detail) => rows.push(`• ${String(detail.label).trim()} : ${String(detail.value).trim()}`));
    rows.push(
      `• Prix unitaire : ${formatMoney(unit, currency)}`,
      `• Sous-total : ${formatMoney(unit * qty, currency)}`
    );
    return rows.join("\n");
  });

  const amount = total === undefined ? items.reduce((sum, line) => sum + cartLineTotal(line), 0) : total;
  const shop = shopUrlOf(business);

  const parts = [
    "🛒 *COMMANDE SALYBOUTIK*",
    "",
    `Bonjour, je souhaite passer cette commande auprès de *${business?.name || "votre boutique"}* :`,
    "",
    blocks.join(`\n\n${SEP}\n\n`),
    "",
    SEP,
    "",
    `💰 *TOTAL : ${formatMoney(amount, currency)}*`,
  ];
  const count = items.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);
  const delivery = deliveryMessageLines(business?.delivery_offer, count, prepaid, { currency, total: amount });
  if (delivery.length) parts.push(...delivery);

  if (business?.name) parts.push("", `🏪 *Boutique :* ${business.name}`);
  if (String(note || "").trim()) parts.push("", `📝 *Précisions :* ${shortText(note, 300)}`);
  // Un seul lien : la fiche du produit s'il n'y en a qu'un (aperçu avec sa photo),
  // sinon la boutique. WhatsApp affiche alors l'aperçu avec l'image.
  const distinct = [...new Set(items.map((line) => line.url).filter(Boolean))];
  const single = distinct.length === 1 ? distinct[0] : shop;
  if (single) parts.push("", `🔗 ${distinct.length === 1 ? "Voir le produit" : "Voir la boutique"} : ${single}`);

  parts.push("", "Merci de confirmer la disponibilité et les modalités de livraison.");
  return parts.join("\n");
}

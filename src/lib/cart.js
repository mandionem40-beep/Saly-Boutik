// Panier de la boutique publique : stockage local par boutique, totaux et
// message WhatsApp prérempli. Aucune vente n'est enregistrée ici : le clic
// ouvre WhatsApp, la commande reste à confirmer par le commerçant.
import { cartOrderMessage } from "@/lib/whatsapp-order";
import { pixelTrack } from "@/lib/meta-pixel";

export const CART_EVENT = "salyboutik:panier";
export const OPEN_CART_EVENT = "salyboutik:ouvrir-panier";

/** Ouvre la feuille du panier depuis n'importe quel bouton de la page. */
export function openCart() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_CART_EVENT));
}

const storageKey = (slug) => `salyboutik:panier:${slug}`;

export function readCart(slug) {
  if (typeof window === "undefined" || !slug) return [];
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((line) => line && line.productId && Number(line.quantity) > 0) : [];
  } catch {
    return [];
  }
}

export function writeCart(slug, lines) {
  if (typeof window === "undefined" || !slug) return;
  try {
    window.localStorage.setItem(storageKey(slug), JSON.stringify(lines));
  } catch {
    /* stockage indisponible : le panier reste en mémoire */
  }
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { slug, lines } }));
}

export function lineKey(line) {
  const options = line?.options || {};
  const signature = Object.keys(options)
    .sort()
    .map((key) => `${key}=${options[key]}`)
    .join("|");
  return `${line?.productId || ""}::${signature}`;
}

export function addLine(slug, line) {
  const lines = readCart(slug);
  const key = lineKey(line);
  const index = lines.findIndex((entry) => lineKey(entry) === key);
  const quantity = Math.min(99, Math.max(1, Number(line.quantity) || 1));
  if (index >= 0) {
    lines[index] = { ...lines[index], ...line, quantity: Math.min(99, (Number(lines[index].quantity) || 1) + quantity) };
  } else {
    lines.push({ ...line, quantity });
  }
  writeCart(slug, lines);
  pixelTrack("AddToCart", {
    content_ids: [String(line.productId)],
    content_name: line.name || "",
    content_type: "product",
    value: (Number(line.price) || 0) * quantity,
    contents: [{ id: String(line.productId), quantity }],
  });
  return lines;
}

export function updateQuantity(slug, key, quantity) {
  const next = Math.min(99, Math.max(0, Number(quantity) || 0));
  const lines = readCart(slug)
    .map((line) => (lineKey(line) === key ? { ...line, quantity: next } : line))
    .filter((line) => line.quantity > 0);
  writeCart(slug, lines);
  return lines;
}

export function removeLine(slug, key) {
  const lines = readCart(slug).filter((line) => lineKey(line) !== key);
  writeCart(slug, lines);
  return lines;
}

export function clearCart(slug) {
  writeCart(slug, []);
  return [];
}

export const cartCount = (lines) => (lines || []).reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);

export const cartTotal = (lines) => (lines || []).reduce((sum, line) => sum + (Number(line.price) || 0) * (Number(line.quantity) || 0), 0);

/**
 * Message WhatsApp complet du panier : chaque ligne reprend le produit réel,
 * ses variantes, son prix, sa photo et sa fiche produit, puis le total.
 */
export function buildOrderMessage({ business, businessName, lines, note, total, prepaid = false }) {
  return cartOrderMessage({
    business: business || (businessName ? { name: businessName } : null),
    lines,
    note,
    prepaid,
    total: total === undefined ? cartTotal(lines) : total,
  });
}

/** Lien WhatsApp correctement encodé (fonctionne sur mobile et ordinateur). */
export function whatsappOrderHref(number, message) {
  const digits = String(number || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

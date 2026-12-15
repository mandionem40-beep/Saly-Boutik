// Calcul d'une commande (sans accès réseau : testable seul).
// Règle de livraison lue dans la boutique (delivery_offer) :
// frais fixes, offerts à partir de N produits.

export function computeOrder(items, products, deliveryOffer = {}) {
  const byId = new Map(products.map((p) => [String(p.id), p]));
  const lines = [];
  const problems = [];
  for (const item of items || []) {
    const product = byId.get(String(item.product_id || ""));
    const qty = Math.floor(Number(item.quantity));
    if (!product) {
      problems.push(`Produit inconnu : ${item.product_id}`);
      continue;
    }
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
      problems.push(`Quantité invalide pour ${product.name}`);
      continue;
    }
    const unit = Number(product.price) || 0;
    lines.push({ product_id: String(product.id), name: product.name, quantity: qty, unit_price: unit, line_total: unit * qty });
  }
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.line_total, 0);
  const offer = deliveryOffer || {};
  const fee = offer.enabled === false ? 0 : Number(offer.fee) || 0;
  const minItems = Number(offer.min_items) || 0;
  const freeDelivery = offer.min_items_enabled !== false && minItems > 0 && count >= minItems;
  const delivery = count === 0 || freeDelivery ? 0 : fee;
  return { lines, problems, count, subtotal, delivery_fee: delivery, free_delivery: freeDelivery, total: subtotal + delivery };
}

export const fcfa = (n) => `${Math.round(Number(n) || 0).toLocaleString("fr-FR").replace(/ | /g, " ")} F`;

export function orderNumber(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BN-${String(date.getFullYear()).slice(2)}${p(date.getMonth() + 1)}${p(date.getDate())}-${rand}`;
}

export function teamMessage(order, brand = "Bio Nora") {
  const lines = (order.items || []).map((l) => `• ${l.quantity} × ${l.name} — ${fcfa(l.line_total)}`).join("\n");
  const pay =
    order.payment_mode === "online"
      ? order.payment_provider === "wave_manual" && order.payment_status !== "paid"
        ? "Paiement Wave (lien marchand) : capture à vérifier sur le compte Wave"
        : order.payment_status === "paid"
        ? "PAYÉ en ligne (Wave/OM)"
        : "Paiement en ligne en attente"
      : "Paiement à la livraison";
  return [
    `🛍️ NOUVELLE COMMANDE ${brand} — ${order.order_number}`,
    "",
    `👤 ${order.customer_name || "-"}`,
    `📞 ${order.customer_phone || "-"}`,
    `📍 ${[order.address, order.city].filter(Boolean).join(", ") || "-"}`,
    "",
    lines,
    "",
    `Sous-total : ${fcfa(order.subtotal)}`,
    `Livraison : ${Number(order.delivery_fee) ? fcfa(order.delivery_fee) : "offerte"}`,
    `TOTAL : ${fcfa(order.total)}`,
    `💳 ${pay}`,
    order.notes ? `📝 ${order.notes}` : "",
  ]
    .filter((line, i, all) => !(line === "" && all[i - 1] === ""))
    .join("\n")
    .trim();
}

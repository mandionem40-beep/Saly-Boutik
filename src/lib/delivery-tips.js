/**
 * Conseils de livraison envoyés après une commande.
 * Le contenu est indépendant du transport (Gmail ou email intégré) : il ne
 * fait que composer le sujet et le corps HTML, jamais l'envoi lui-même.
 */

const BRAND = "#E5242A";

const escape = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const fcfa = (amount) => `${Number(amount || 0).toLocaleString("fr-FR")} FCFA`;

function lines(items = []) {
  return items
    .filter((item) => item && item.name)
    .map(
      (item) =>
        `<tr><td style="padding:4px 0">${escape(item.name)}${
          item.quantity > 1 ? ` × ${Number(item.quantity)}` : ""
        }</td><td align="right" style="padding:4px 0;white-space:nowrap">${fcfa(
          Number(item.price || 0) * Number(item.quantity || 1)
        )}</td></tr>`
    )
    .join("");
}

function shell({ title, intro, body, footer }) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#111;line-height:1.6;max-width:560px">
  <h2 style="color:${BRAND};margin:0 0 8px;font-size:20px">${escape(title)}</h2>
  <p style="margin:0 0 14px">${intro}</p>
  ${body}
  <p style="margin:18px 0 0;font-size:12px;color:#6B7280">${footer}</p>
  <p style="margin:14px 0 0;font-size:12px;color:#6B7280">Saly Boutik — Ta boutique en une page.</p>
</div>`;
}

function orderBlock({ orderRef, items, total }) {
  const rows = lines(items);
  if (!rows) return "";
  return `<table style="width:100%;border-collapse:collapse;border-top:1px solid #E5E7EB;border-bottom:1px solid #E5E7EB;margin:0 0 14px;font-size:13px">
    ${rows}
    <tr><td style="padding:8px 0;font-weight:700">Total</td><td align="right" style="padding:8px 0;font-weight:700">${fcfa(
      total
    )}</td></tr>
  </table>${
    orderRef
      ? `<p style="margin:0 0 14px;font-size:12px;color:#6B7280">Référence : ${escape(orderRef)}</p>`
      : ""
  }`;
}

/** Conseils envoyés au commerçant pour bien livrer et relancer son client. */
export function merchantDeliveryTips({ businessName, customerName, customerPhone, items, total, orderRef }) {
  const name = customerName || "ton client";
  const body = `${orderBlock({ orderRef, items, total })}
  <p style="margin:0 0 8px;font-weight:700">Les 6 réflexes d'une livraison réussie</p>
  <ol style="margin:0 0 14px;padding-left:18px">
    <li>Confirme l'adresse exacte et le numéro de ${escape(name)}${
    customerPhone ? ` (${escape(customerPhone)})` : ""
  } avant de partir.</li>
    <li>Propose un créneau précis : un client prévenu attend sereinement.</li>
    <li>Emballage propre et fermé : c'est l'image de ${escape(businessName || "ta boutique")}.</li>
    <li>Envoie un message WhatsApp au départ du livreur avec l'heure estimée.</li>
    <li>À la remise, fais vérifier le produit devant toi, puis encaisse le montant convenu.</li>
    <li>Le lendemain, demande un avis client : il fera revenir ce client et rassurera les autres.</li>
  </ol>`;

  return {
    subject: `Commande de ${name} : conseils de livraison`,
    html: shell({
      title: "Nouvelle commande à livrer",
      intro: `${escape(name)} vient de passer commande sur ${escape(businessName || "ta boutique")}. Voici comment livrer sans fausse note.`,
      body,
      footer: "Astuce : garde la conversation WhatsApp ouverte jusqu'à la confirmation de réception.",
    }),
  };
}

/** Message envoyé au client après son achat : suivi et bonnes pratiques. */
export function customerDeliveryTips({ businessName, customerName, items, total, orderRef, whatsapp }) {
  const shop = escape(businessName || "la boutique");
  const wa = String(whatsapp || "").replace(/[^\d]/g, "");
  const body = `${orderBlock({ orderRef, items, total })}
  <p style="margin:0 0 8px;font-weight:700">Ce qui se passe maintenant</p>
  <ul style="margin:0 0 14px;padding-left:18px">
    <li>${shop} confirme ta commande et te propose un créneau de livraison.</li>
    <li>Garde ton téléphone joignable le jour de la livraison.</li>
    <li>Prépare le montant exact pour gagner du temps à la remise.</li>
    <li>Vérifie ton produit devant le livreur avant de payer.</li>
    <li>Un souci ? Écris tout de suite à ${shop}${
    wa ? ` sur WhatsApp au +${wa}` : ""
  } : tout se règle plus vite le jour même.</li>
  </ul>`;

  return {
    subject: `Ta commande chez ${businessName || "Saly Boutik"} : conseils de livraison`,
    html: shell({
      title: "Merci pour ta commande",
      intro: `${customerName ? `Bonjour ${escape(customerName)}, ` : "Bonjour, "}ta commande chez ${shop} est bien notée. Voici comment la livraison va se passer.`,
      body,
      footer: "Conserve cet email : il récapitule ta commande et les bons réflexes.",
    }),
  };
}

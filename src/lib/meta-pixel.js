// Pixel Meta (Facebook / Instagram Ads) de chaque boutique, sur le modèle de
// Chariow : le commerçant colle seulement l'identifiant de son pixel, Saly
// Boutik charge le script officiel et envoie les événements standard.
//   PageView          chaque page de la boutique
//   ViewContent       fiche produit
//   AddToCart         ajout au panier
//   InitiateCheckout  ouverture du panier / début de commande
//   Lead + Contact    commande envoyée sur WhatsApp
// Aucun code tiers n'est accepté : uniquement des chiffres.

export function pixelIdOf(value) {
  const digits = String(value || "")
    .replace(/\s+/g, "")
    .trim();
  return /^\d{10,20}$/.test(digits) ? digits : "";
}

const state = { id: "", currency: "XOF", lastPath: "" };

function loadScript() {
  if (typeof window === "undefined" || window.fbq) return;
  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  /* eslint-enable */
}

/** Active le pixel de la boutique (une seule fois par identifiant) et compte la page vue. */
export function startPixel(id, { currency } = {}) {
  const pixel = pixelIdOf(id);
  if (typeof window === "undefined" || !pixel) return false;
  if (currency) state.currency = String(currency).toUpperCase();
  if (state.id !== pixel) {
    loadScript();
    window.fbq("init", pixel);
    state.id = pixel;
    state.lastPath = "";
  }
  const path = window.location.pathname + window.location.search;
  if (state.lastPath !== path) {
    state.lastPath = path;
    window.fbq("track", "PageView");
  }
  return true;
}

/** Événement standard Meta, envoyé seulement si un pixel est actif sur la page. */
export function pixelTrack(event, params = {}) {
  if (typeof window === "undefined" || !state.id || typeof window.fbq !== "function") return;
  const payload = { currency: state.currency, ...params };
  if (payload.value !== undefined) payload.value = Number(payload.value) || 0;
  try {
    window.fbq("trackSingle", state.id, event, payload);
  } catch {
    /* bloqueur de publicité : la boutique continue de fonctionner */
  }
}

export const pixelActive = () => Boolean(state.id);

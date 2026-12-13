import { pixelIdOf } from "@/lib/meta-pixel";
import { waLink } from "@/lib/format";
import { currencyCode, formatMoney } from "@/lib/currencies";
import { productOrderMessage } from "@/lib/whatsapp-order";
import { PLATFORM_BY_KEY, platformKey } from "@/lib/platforms";
import { activityFor } from "@/lib/activity-config";
import { normalizeTrustBadges } from "@/lib/trust-badges";
import { normalizeDeliveryOffer } from "@/lib/delivery-offer";

export const THEME_PRESETS = [
  { key: "saly", label: "Rouge & blanc", primary: "#E5242A", secondary: "#111111", accent: "#E5242A", background: "#FFFFFF", text: "#111111", button_color: "#E5242A" },
  { key: "noir-or", label: "Noir & or", primary: "#111111", secondary: "#C9A227", accent: "#C9A227", background: "#FFFFFF", text: "#111111", button_color: "#111111" },
  { key: "bleu", label: "Bleu & blanc", primary: "#1D4ED8", secondary: "#0F172A", accent: "#1D4ED8", background: "#F8FAFF", text: "#0F172A", button_color: "#1D4ED8" },
  { key: "tech", label: "Tech & bleu", primary: "#087BFF", secondary: "#061A3A", accent: "#28B8FF", background: "#FFFFFF", text: "#111827", button_color: "#087BFF" },
  { key: "vert", label: "Vert & blanc", primary: "#15803D", secondary: "#052E16", accent: "#15803D", background: "#F7FDF9", text: "#052E16", button_color: "#15803D" },
  { key: "orange", label: "Orange & noir", primary: "#EA580C", secondary: "#111111", accent: "#EA580C", background: "#FFF9F5", text: "#111111", button_color: "#EA580C" },
  { key: "rose", label: "Rose & blanc", primary: "#DB2777", secondary: "#500724", accent: "#DB2777", background: "#FFF7FB", text: "#500724", button_color: "#DB2777" },
  { key: "violet", label: "Violet & blanc", primary: "#7C3AED", secondary: "#2E1065", accent: "#7C3AED", background: "#FAF8FF", text: "#2E1065", button_color: "#7C3AED" },
  { key: "beige", label: "Beige & marron", primary: "#8B5E34", secondary: "#3E2C1C", accent: "#8B5E34", background: "#FFFDF9", text: "#3E2C1C", button_color: "#8B5E34" },
  { key: "terroir", label: "Terroir & safran", primary: "#5A1D1D", secondary: "#111111", accent: "#F5B93B", background: "#FFFDF9", text: "#1A1A1A", button_color: "#1EA75A" },
];

export const DEFAULT_THEME = {
  preset: "saly",
  primary: "#E5242A",
  secondary: "#111111",
  accent: "#E5242A",
  background: "#FFFFFF",
  text: "#111111",
  button_color: "#E5242A",
  button_style: "filled",
};

export const BUTTON_STYLES = [
  { value: "filled", label: "Boutons pleins" },
  { value: "soft", label: "Fond clair" },
  { value: "outline", label: "Contour" },
  { value: "dark", label: "Boutons noirs" },
];

export const BANNER_EFFECTS = [
  { value: "clean", label: "Aucun effet" },
  { value: "vignette", label: "Vignette douce" },
  { value: "duotone", label: "Teinte de marque" },
  { value: "frame", label: "Cadre lumineux" },
];

export const DEFAULT_WHATSAPP_MESSAGE =
  "Bonjour, je suis intéressé(e) par votre produit : {produit}. Prix affiché : {prix}. Pouvez-vous me donner plus d'informations ?\n{lien}";

export const SECTION_DEFS = [
  { key: "banner", label: "Bannière du commerce", title: "" },
  { key: "about", label: "Informations principales", title: "À propos" },
  { key: "stories", label: "Stories / Flash", title: "Stories & offres flash" },
  { key: "links", label: "Réseaux sociaux", title: "Suivez-nous" },
  { key: "hours", label: "Horaires", title: "Horaires d'ouverture" },
  { key: "categories", label: "Catégories de produits", title: "Nos catégories" },
  { key: "nouveautes", label: "Nouveautés", title: "Nos nouveautés" },
  { key: "catalogue", label: "Produits phares", title: "Nos produits phares" },
  { key: "promotions", label: "Promotions", title: "Nos promotions" },
  { key: "whatsapp", label: "Bouton WhatsApp", title: "" },
  { key: "location", label: "Localisation", title: "Nous trouver" },
  { key: "infos", label: "Informations pratiques", title: "Informations pratiques" },
  { key: "vcard", label: "Contact (enregistrer la fiche)", title: "" },
];

export const NAV_DEFS = [
  { key: "accueil", label: "Accueil" },
  { key: "catalogue", label: "Catalogue" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "contact", label: "Contact" },
];

// Conservé pour les composants qui listent encore les icônes.
export const LINK_PLATFORMS = Object.values(PLATFORM_BY_KEY);

function hexToRgb(hex) {
  const value = String(hex || "").replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  if (full.length !== 6) return { r: 17, g: 17, b: 17 };
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function contrastText(hex) {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#111111" : "#FFFFFF";
}

export function themeOf(business) {
  return {
    preset: business?.theme_preset || DEFAULT_THEME.preset,
    primary: business?.primary_color || DEFAULT_THEME.primary,
    secondary: business?.secondary_color || DEFAULT_THEME.secondary,
    accent: business?.accent_color || DEFAULT_THEME.accent,
    background: business?.background_color || DEFAULT_THEME.background,
    text: business?.text_color || DEFAULT_THEME.text,
    button_color: business?.button_color || business?.primary_color || DEFAULT_THEME.button_color,
    button_style: business?.button_style || DEFAULT_THEME.button_style,
  };
}

export function sectionsOf(business) {
  const stored = Array.isArray(business?.sections) ? business.sections : [];
  return SECTION_DEFS.map((def, i) => {
    const match = stored.find((s) => s.key === def.key);
    return {
      key: def.key,
      label: def.label,
      title: match?.title ?? def.title,
      active: match ? match.active !== false : !["infos", "whatsapp"].includes(def.key),
      order: match?.order ?? i,
    };
  }).sort((a, b) => a.order - b.order);
}

export function navOf(business) {
  const stored = Array.isArray(business?.nav) ? business.nav : [];
  return NAV_DEFS.map((def, i) => {
    // L'onglet « Promotions » a laissé place à un accès direct à WhatsApp.
    const legacy = def.key === "whatsapp" ? stored.find((n) => n.key === "promotions") : null;
    const match = stored.find((n) => n.key === def.key) || legacy;
    return {
      key: def.key,
      label: legacy ? def.label : match?.label || def.label,
      active: match ? match.active !== false : true,
      order: match?.order ?? i,
    };
  }).sort((a, b) => a.order - b.order);
}

/** Lien WhatsApp direct vers le commerce (bouton « WhatsApp » de la page). */
export function businessWhatsappHref(business) {
  if (business?.whatsapp_enabled === false) return "";
  const number = business?.whatsapp || business?.phone || "";
  if (!number) return "";
  return waLink(number, `Bonjour ${business?.name || ""}, je vous contacte depuis votre page Saly Boutik.`.trim());
}

function autoLinks(business) {
  const list = [];
  const add = (key, value) => {
    if (!value) return;
    const platform = PLATFORM_BY_KEY[key];
    if (!platform) return;
    list.push({ platform: key, label: platform.label, url: value, icon: key, active: true });
  };
  add("whatsapp", business?.whatsapp);
  add("whatsapp_group", business?.whatsapp_group);
  add("phone", business?.phone);
  add("instagram", business?.instagram);
  add("facebook", business?.facebook);
  add("tiktok", business?.tiktok);
  add("snapchat", business?.snapchat);
  add("youtube", business?.youtube);
  add("telegram", business?.telegram);
  add("messenger", business?.messenger);
  add("linkedin", business?.linkedin);
  add("pinterest", business?.pinterest);
  add("x", business?.x_account);
  add("email", business?.email);
  add("maps", business?.maps_url);
  add("website", business?.website);
  return list.map((l, i) => ({ ...l, order: i }));
}

export function linksOf(business) {
  const stored = Array.isArray(business?.links) ? business.links : [];
  const list = stored.length ? stored : autoLinks(business);
  return list
    .filter((l) => l && l.active !== false && String(l.url || "").trim())
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((l) => ({ ...l, platform: platformKey(l) }));
}

export function linkHref(link, business) {
  const raw = String(link?.url || "").trim();
  if (!raw) return "";
  const kind = PLATFORM_BY_KEY[platformKey(link)]?.kind || "url";
  if (kind === "whatsapp") {
    if (/^https?:\/\//i.test(raw)) return raw;
    const text =
      String(link?.message || "").trim() ||
      `Bonjour ${business?.name || ""}, je vous contacte depuis votre page Saly Boutik.`;
    return waLink(raw, text);
  }
  if (kind === "maps") {
    if (/^https?:\/\//i.test(raw)) return raw;
    return `https://maps.google.com/?q=${encodeURIComponent(raw)}`;
  }
  if (kind === "tel") return raw.startsWith("tel:") ? raw : `tel:${raw.replace(/\s/g, "")}`;
  if (kind === "email") return raw.startsWith("mailto:") ? raw : `mailto:${raw}`;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(raw)) return raw;
  return `https://${raw}`;
}

export function productUrl(slug, productId, origin) {
  const path = `/b/${slug}/p/${productId}`;
  const base = origin || (typeof window !== "undefined" ? window.location.origin : "");
  return base ? `${base}${path}` : path;
}

export function productMessage(business, product, url) {
  const template = String(business?.whatsapp_message || "").trim() || DEFAULT_WHATSAPP_MESSAGE;
  return template
    .replace(/\{produit\}/g, product?.name || "")
    .replace(
      /\{prix\}/g,
      product?.price ? formatMoney(product.price, currencyCode(business?.currency)) : "prix sur demande"
    )
    .replace(/\{lien\}/g, url || "");
}

/**
 * Lien de commande WhatsApp pour un produit : le message contient toujours le
 * produit exact (nom, prix, quantité choisie, variantes, photo, lien fiche et
 * boutique), même si le commerçant a personnalisé son message d'accueil.
 */
export function productWhatsappHref(business, product, quantity = 1, extra = {}) {
  // Commande produit : le numéro reste disponible même si le bouton de
  // contact WhatsApp général est désactivé (order_whatsapp).
  const number = business?.order_whatsapp || business?.whatsapp || business?.phone || "";
  if (!number) return "";
  return waLink(number, productOrderMessage({ business, product, quantity, ...extra }));
}

export function configFromBusiness(business) {
  const theme = themeOf(business);
  return {
    name: business?.name || "",
    slug: business?.slug || "",
    tagline: business?.tagline || "",
    banner_badge: business?.banner_badge || "",
    banner_effect: business?.banner_effect || "vignette",
    category: business?.category || "",
    city: business?.city || "",
    description: business?.description || "",
    address: business?.address || "",
    phone: business?.phone || "",
    whatsapp: business?.whatsapp || "",
    whatsapp_group: business?.whatsapp_group || "",
    email: business?.email || "",
    website: business?.website || "",
    instagram: business?.instagram || "",
    facebook: business?.facebook || "",
    tiktok: business?.tiktok || "",
    snapchat: business?.snapchat || "",
    youtube: business?.youtube || "",
    telegram: business?.telegram || "",
    messenger: business?.messenger || "",
    linkedin: business?.linkedin || "",
    pinterest: business?.pinterest || "",
    x_account: business?.x_account || "",
    maps_url: business?.maps_url || "",
    hours: business?.hours || "",
    hours_config: business?.hours_config || [],
    timezone: business?.timezone || "Africa/Dakar",
    social_style: business?.social_style || "grid",
    whatsapp_message: business?.whatsapp_message || "",
    whatsapp_enabled: business?.whatsapp_enabled !== false,
    categories: business?.categories || [],
    category_items: business?.category_items || [],
    catalog_title: business?.catalog_title || "",
    logo: business?.logo || "",
    cover_image: business?.cover_image || "",
    verified: business?.verified === true,
    theme,
    links: Array.isArray(business?.links) && business.links.length ? business.links : autoLinks(business),
    sections: sectionsOf(business),
    nav: navOf(business),
  };
}

export function businessPatchFromConfig(config) {
  return {
    name: config.name,
    slug: config.slug,
    tagline: config.tagline,
    banner_badge: config.banner_badge,
    banner_effect: config.banner_effect,
    category: config.category,
    city: config.city,
    description: config.description,
    address: config.address,
    phone: config.phone,
    whatsapp: config.whatsapp,
    whatsapp_group: config.whatsapp_group,
    email: config.email,
    website: config.website,
    instagram: config.instagram,
    facebook: config.facebook,
    tiktok: config.tiktok,
    snapchat: config.snapchat,
    youtube: config.youtube,
    telegram: config.telegram,
    messenger: config.messenger,
    linkedin: config.linkedin,
    pinterest: config.pinterest,
    x_account: config.x_account,
    maps_url: config.maps_url,
    hours: config.hours,
    hours_config: config.hours_config,
    timezone: config.timezone,
    social_style: config.social_style,
    whatsapp_message: config.whatsapp_message,
    whatsapp_enabled: config.whatsapp_enabled !== false,
    categories: config.categories,
    category_items: config.category_items || [],
    catalog_title: config.catalog_title,
    logo: config.logo,
    cover_image: config.cover_image,
    verified: config.verified,
    theme_preset: config.theme.preset,
    primary_color: config.theme.primary,
    secondary_color: config.theme.secondary,
    accent_color: config.theme.accent,
    background_color: config.theme.background,
    text_color: config.theme.text,
    button_color: config.theme.button_color,
    button_style: config.theme.button_style,
    links: config.links,
    sections: config.sections,
    nav: config.nav,
  };
}

export function activePromotions(promotions) {
  const today = new Date().toISOString().slice(0, 10);
  return (promotions || []).filter((p) => {
    if (p.is_active === false) return false;
    if (p.starts_on && p.starts_on.slice(0, 10) > today) return false;
    if (p.ends_on && p.ends_on.slice(0, 10) < today) return false;
    return true;
  });
}

export function discountPercent(price, promoPrice) {
  const normal = Number(price);
  const promo = Number(promoPrice);
  if (!normal || !promo || promo >= normal) return null;
  return Math.round(((normal - promo) / normal) * 100);
}

/**
 * Construit les données de la page publique à partir d'un commerce
 * (utilisé par le serveur et par l'aperçu de l'éditeur).
 */
export function pageDataFromBusiness(
  business,
  {
    products = [],
    promotions = [],
    updates = [],
    stories = [],
    cardLayout = "standard",
    categoryLayout = "band",
    promoBadges = true,
    origin = "",
    freePlan = false,
    owner = false,
  } = {}
) {
  const theme = themeOf(business);
  // Bouton WhatsApp général : désactivable sans effacer le numéro enregistré.
  const whatsappOn = business.whatsapp_enabled !== false;
  // Catégories gérées par le commerçant (image, visibilité, ordre), avec
  // repli sur les anciens noms enregistrés.
  const categoryItems = (Array.isArray(business.category_items) && business.category_items.length
    ? business.category_items
    : (business.categories || []).map((name) => ({ name, image: "" }))
  )
    .filter((c) => c && c.name && c.active !== false)
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((c) => ({ name: c.name, image: c.image || "" }));

  return {
    business: {
      id: business.id,
      origin,
      name: business.name,
      slug: business.slug,
      logo: business.logo,
      cover_image: business.cover_image,
      description: business.description,
      tagline: business.tagline,
      banner_badge: business.banner_badge || "",
      banner_effect: business.banner_effect || "vignette",
      meta_pixel_id: pixelIdOf(business.meta_pixel_id),
      auto_palette: business.auto_palette === true,
      delivery_offer: normalizeDeliveryOffer(business.delivery_offer),
      trust_badges: normalizeTrustBadges(business.trust_badges),
      category: business.category,
      city: business.city,
      phone: business.phone,
      whatsapp: whatsappOn ? business.whatsapp : "",
      order_whatsapp: business.whatsapp || business.phone || "",
      whatsapp_enabled: whatsappOn,
      whatsapp_group: business.whatsapp_group,
      email: business.email,
      website: business.website,
      instagram: business.instagram,
      facebook: business.facebook,
      tiktok: business.tiktok,
      snapchat: business.snapchat,
      youtube: business.youtube,
      telegram: business.telegram,
      messenger: business.messenger,
      linkedin: business.linkedin,
      pinterest: business.pinterest,
      x_account: business.x_account,
      maps_url: business.maps_url,
      address: business.address,
      hours: business.hours,
      hours_config: business.hours_config || [],
      always_open: business.always_open === true,
      timezone: business.timezone || "Africa/Dakar",
      currency: currencyCode(business.currency),
      social_style: business.social_style || "grid",
      whatsapp_message: business.whatsapp_message || "",
      categories: business.categories || [],
      category_items: categoryItems,
      catalog_title: business.catalog_title,
      verified: business.verified === true,
      card_layout: cardLayout || activityFor(business).display,
      display_mode: business.display_mode || cardLayout || activityFor(business).display,
      category_layout: categoryLayout,
      promo_badges: promoBadges !== false,
      free_plan: freePlan === true,
      is_owner: owner === true,
      activity: activityFor(business),
      item_type: activityFor(business).item_type,
      section_label: activityFor(business).section_label,
      cta_label: activityFor(business).cta_label,
      theme,
      links: linksOf(business),
      sections: sectionsOf(business).filter((s) => s.active),
      nav: (() => {
        const activeSections = sectionsOf(business).filter((s) => s.active).map((s) => s.key);
        const targets = { catalogue: "catalogue", contact: "links" };
        return navOf(business)
          .filter((n) => n.active)
          .filter(
            (n) =>
              n.key === "accueil" ||
              n.key === "contact" ||
              (n.key === "whatsapp" && whatsappOn && !!(business.whatsapp || business.phone)) ||
              activeSections.includes(targets[n.key])
          );
      })(),
    },
    products: (products || [])
      .filter((p) => p.is_available !== false && p.is_hidden !== true)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        // Si la photo principale manque, la première photo de la galerie sert
        // d'aperçu : aucun contenu ne reste sans visuel.
        image: p.image || (Array.isArray(p.images) ? p.images[0] : "") || "",
        images: p.images || [],
        price: p.price,
        old_price: p.old_price,
        category: p.category,
        stock_status: p.stock_status || "in_stock",
        is_new: p.is_new === true,
        is_promotion: p.is_promotion === true,
        is_featured: p.is_featured === true,
        sort_order: p.sort_order || 0,
        content_type: p.content_type || "product",
        price_unit: p.price_unit || "unit",
        price_from: p.price_from === true,
        on_quote: p.on_quote === true,
        location: p.location || "",
        details: (p.details || []).filter((d) => d && d.value),
        duration: p.duration || "",
        conditions: p.conditions || "",
        deposit: p.deposit ?? null,
        variants_enabled: p.variants_enabled === true,
        variant_options:
          p.variants_enabled === true && Array.isArray(p.variant_options) ? p.variant_options : [],
        variant_combinations:
          p.variants_enabled === true && Array.isArray(p.variant_combinations) ? p.variant_combinations : [],
        customization: p.customization?.enabled ? p.customization : null,
      })),
    promotions: activePromotions(promotions).map((p) => ({
      id: p.id,
      product_id: p.product_id,
      title: p.title,
      description: p.description,
      image: p.image,
      price: p.price,
      promo_price: p.promo_price,
      discount: p.discount,
      ends_on: p.ends_on,
    })),
    updates: (updates || []).map((u) => ({
      id: u.id,
      title: u.title,
      body: u.body,
      image: u.image,
      created_date: u.created_date,
    })),
    stories: (stories || []).map((s) => ({
      id: s.id,
      type: s.type,
      title: s.title,
      description: s.description || "",
      media_type: s.media_type || "image",
      image: s.image || "",
      video_url: s.video_url || "",
      product_id: s.product_id || "",
      price: s.price ?? null,
      promo_price: s.promo_price ?? null,
      discount: s.discount ?? 0,
      cta_label: s.cta_label || "",
      cta_url: s.cta_url || "",
      duration_key: s.duration_key || "24h",
      expires_at: s.expires_at || "",
    })),
  };
}

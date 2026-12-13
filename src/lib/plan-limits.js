// Configuration centrale des forfaits : aucune limite n'est codée en dur dans
// les composants. Un forfait absent ou incomplet retombe sur ces valeurs.

export const STORY_TYPES = [
  { value: "FLASH", label: "Promotion Flash", icon: "zap" },
  { value: "PRODUCT", label: "Story produit", icon: "package" },
  { value: "VIDEO", label: "Vidéo produit", icon: "video" },
  { value: "NEW", label: "Nouveauté", icon: "sparkles" },
  { value: "STATUS", label: "Statut / actualité", icon: "megaphone" },
  { value: "TIPS", label: "Conseil / explication produit", icon: "lightbulb" },
];

/** Durée maximale d'une vidéo de Story : 5 minutes. */
export const STORY_VIDEO_MAX_SECONDS = 300;

export const STORY_TYPE_LABELS = Object.fromEntries(STORY_TYPES.map((t) => [t.value, t.label]));

export const STORY_DURATIONS = [
  { value: "24h", label: "24 heures", hours: 24 },
  { value: "48h", label: "48 heures", hours: 48 },
  { value: "7d", label: "7 jours", hours: 168 },
  { value: "custom", label: "Durée personnalisée", hours: 0 },
  { value: "unlimited", label: "Sans fin (toujours visible)", hours: 0 },
];

export const STORY_DURATION_MAP = Object.fromEntries(STORY_DURATIONS.map((d) => [d.value, d]));

export const STORY_STATUSES = [
  { value: "DRAFT", label: "Brouillon", tone: "bg-[#F1F2F4] text-[#111]" },
  { value: "SCHEDULED", label: "Programmée", tone: "bg-[#FEF3C7] text-[#92400E]" },
  { value: "ACTIVE", label: "Active", tone: "bg-[#DCFCE7] text-[#166534]" },
  { value: "DISABLED", label: "Désactivée", tone: "bg-[#F1F2F4] text-[#4A4A4A]" },
  { value: "EXPIRED", label: "Expirée", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  { value: "ARCHIVED", label: "Archivée", tone: "bg-[#EDE9FE] text-[#5B21B6]" },
];

export function storyStatusInfo(value) {
  return STORY_STATUSES.find((s) => s.value === value) || STORY_STATUSES[0];
}

export const CARD_LAYOUTS = [
  { value: "standard", label: "Standard" },
  { value: "compact", label: "Compact" },
  { value: "premium", label: "Premium" },
  { value: "list", label: "Liste" },
  { value: "gallery", label: "Galerie" },
];

// Affichage des catégories sur la vitrine : la « bande » (ronds photo qui
// défilent, comme des stories) est l'affichage par défaut.
export const CATEGORY_LAYOUTS = [
  { value: "band", label: "Bande (ronds qui défilent)" },
  { value: "square", label: "Tuiles carrées" },
  { value: "landscape", label: "Tuiles paysage" },
  { value: "compact", label: "Compact" },
];

export const DEFAULT_PLAN = {
  name: "Saly Boutik",
  max_products: 4,
  max_categories: 0,
  max_gallery: 2,
  promo_badges: false,
  stats_enabled: false,
  content_types: ["product", "dish", "rental", "vehicle", "service", "portfolio"],
  max_promotions: 0,
  max_links: 12,
  max_stories: 0,
  story_types: ["FLASH", "PRODUCT", "VIDEO", "NEW", "STATUS", "TIPS"],
  story_durations: ["24h", "48h", "7d", "unlimited"],
  allow_videos: true,
  allow_flash_promotions: true,
  max_story_video_mb: 500,
  max_video_seconds: STORY_VIDEO_MAX_SECONDS,
  max_image_mb: 5,
  card_layout: "standard",
  category_layout: "band",
  custom_theme: true,
  catalog_enabled: true,
};

/**
 * Grille officielle des forfaits : source unique de vérité, vérifiée côté
 * serveur. Un forfait reconnu par son nom ou son identifiant applique
 * exactement ces limites, quelles que soient les valeurs de l'offre.
 */
// Les statistiques (visites, scans, clics) sont réservées au forfait le plus
// élevé : elles ne sont même pas enregistrées pour les autres, ce qui ménage
// l'espace de la base. Photos et produits sont plafonnés pour le stockage.
export const PLAN_TIERS = {
  free: { max_products: 4, max_gallery: 2, categories: true, promo_badges: false, stats: false },
  starter: { max_products: 10, max_gallery: 3, categories: true, promo_badges: true, stats: false },
  business: { max_products: 20, max_gallery: 4, categories: true, promo_badges: true, stats: false },
  premium: { max_products: 60, max_gallery: 5, categories: true, promo_badges: true, stats: true },
};

/** Le forfait donne-t-il accès aux statistiques ? */
export function allowsStats(plan) {
  return plan?.stats_enabled === true;
}

const TIER_PATTERNS = [
  ["premium", /(premium|elite|illimit)/i],
  ["business", /(business|professionnel|\bpro\b)/i],
  ["starter", /(starter|essentiel|basic|d[ée]marrage)/i],
];

/** Palier réellement appliqué (chaîne vide si le forfait est personnalisé). */
export function planTier(offer, orderName = "") {
  if (!offer) return "free";
  const haystack = `${offer.slug || ""} ${offer.name || ""} ${orderName || ""}`;
  const found = TIER_PATTERNS.find(([, pattern]) => pattern.test(haystack));
  return found ? found[0] : "";
}

/** Les badges promotion sont-ils inclus dans ce forfait ? */
export function allowsPromoBadges(plan) {
  return plan?.promo_badges === true;
}

const num = (value, fallback) => {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const bool = (value, fallback) => (value === undefined || value === null ? fallback : value === true);

const withAll = (values, extra) => [...values, ...extra.filter((v) => !values.includes(v))];

const list = (value, fallback) => (Array.isArray(value) && value.length ? value : fallback);

/** Normalise un forfait (issu de la base) en limites exploitables partout. */
export function planLimits(offer, orderName = "") {
  if (!offer) {
    return {
      ...DEFAULT_PLAN,
      name: orderName || DEFAULT_PLAN.name,
      offer_id: "",
      tier: "free",
      promo_badges: false,
      stats_enabled: false,
    };
  }
  const base = {
    name: orderName || offer.name || DEFAULT_PLAN.name,
    offer_id: offer.id || "",
    max_products: num(offer.max_products, DEFAULT_PLAN.max_products),
    max_categories: num(offer.max_categories, DEFAULT_PLAN.max_categories),
    max_gallery: num(offer.max_gallery, DEFAULT_PLAN.max_gallery),
    content_types: list(offer.content_types, DEFAULT_PLAN.content_types),
    max_promotions: num(offer.max_promotions, DEFAULT_PLAN.max_promotions),
    max_links: num(offer.max_links, DEFAULT_PLAN.max_links),
    max_stories: num(offer.max_stories, DEFAULT_PLAN.max_stories),
    // Vidéos (jusqu'à 5 min), Stories « Conseil » et durée sans fin sont
    // ouvertes à tous les forfaits qui incluent les Stories.
    story_types: withAll(list(offer.story_types, DEFAULT_PLAN.story_types), ["VIDEO", "TIPS"]),
    story_durations: withAll(list(offer.story_durations, DEFAULT_PLAN.story_durations), ["unlimited"]),
    allow_videos: true,
    allow_flash_promotions: bool(offer.allow_flash_promotions, DEFAULT_PLAN.allow_flash_promotions),
    max_story_video_mb: Math.max(num(offer.max_story_video_mb, DEFAULT_PLAN.max_story_video_mb), DEFAULT_PLAN.max_story_video_mb),
    max_video_seconds: STORY_VIDEO_MAX_SECONDS,
    max_image_mb: num(offer.max_image_mb, DEFAULT_PLAN.max_image_mb),
    card_layout: CARD_LAYOUTS.some((c) => c.value === offer.card_layout) ? offer.card_layout : DEFAULT_PLAN.card_layout,
    card_layout_custom: CARD_LAYOUTS.some((c) => c.value === offer.card_layout),
    category_layout: CATEGORY_LAYOUTS.some((c) => c.value === offer.category_layout) ? offer.category_layout : DEFAULT_PLAN.category_layout,
    custom_theme: bool(offer.custom_theme, DEFAULT_PLAN.custom_theme),
    catalog_enabled: bool(offer.catalog_enabled, DEFAULT_PLAN.catalog_enabled),
    stickers: num(offer.stickers, 1),
  };

  const tier = planTier(offer, orderName);
  const limits = PLAN_TIERS[tier];
  if (!limits) return { ...base, tier: "", promo_badges: true, stats_enabled: offer.stats_enabled === true };

  return {
    ...base,
    tier,
    max_products: limits.max_products,
    max_gallery: limits.max_gallery,
    max_categories: limits.categories ? Math.max(num(offer.max_categories, 8), 8) : 0,
    promo_badges: limits.promo_badges,
    stats_enabled: limits.stats,
  };
}

/** Durée autorisée par le forfait, avec calcul de la date de fin. */
export function storyExpiry(plan, durationKey, customEnd) {
  const allowed = plan.story_durations || DEFAULT_PLAN.story_durations;
  const key = allowed.includes(durationKey) ? durationKey : allowed[0] || "24h";
  const def = STORY_DURATION_MAP[key] || STORY_DURATION_MAP["24h"];

  if (key === "unlimited") return { key, expires_at: "", allowed };
  if (key === "custom") {
    if (!allowed.includes("custom") || !customEnd) {
      throw Object.assign(new Error("Choisissez une date de fin pour cette Story."), { status: 400 });
    }
    const end = new Date(customEnd);
    if (Number.isNaN(end.getTime()) || end.getTime() <= Date.now()) {
      throw Object.assign(new Error("La date de fin doit être dans le futur."), { status: 400 });
    }
    return { key, expires_at: end.toISOString(), allowed };
  }

  const end = new Date(Date.now() + def.hours * 3600 * 1000);
  return { key, expires_at: end.toISOString(), allowed };
}

/** Le forfait autorise-t-il ce type de contenu ? (vérifié aussi côté serveur) */
export function allowsContentType(plan, type) {
  const allowed = plan?.content_types || DEFAULT_PLAN.content_types;
  return allowed.includes(type);
}

/** Nombre de photos complémentaires autorisées par contenu. */
export function galleryLimit(plan) {
  return num(plan?.max_gallery, DEFAULT_PLAN.max_gallery);
}

// ------------------------------------------------- Validité du forfait gratuit

export const FREE_PLAN_DAYS = 30;

/**
 * Validité du forfait gratuit : 30 jours à compter de la mise en ligne.
 * Calculée à la lecture, jamais stockée en double.
 */
export function planValidity(business, plan) {
  if (!plan || plan.tier !== "free") return null;
  const start = business?.published_at || business?.created_date;
  if (!start) return null;
  const startAt = new Date(start);
  if (Number.isNaN(startAt.getTime())) return null;
  const endAt = new Date(startAt.getTime() + FREE_PLAN_DAYS * 86400000);
  const daysLeft = Math.max(0, Math.ceil((endAt.getTime() - Date.now()) / 86400000));
  return { start: startAt.toISOString(), expires_at: endAt.toISOString(), days_left: daysLeft, expired: daysLeft <= 0, days: FREE_PLAN_DAYS };
}

/** Une Story est visible publiquement si elle est active et non expirée. */
export function isStoryLive(story, now = Date.now()) {
  if (!story || story.status !== "ACTIVE") return false;
  if (story.starts_at && new Date(story.starts_at).getTime() > now) return false;
  if (story.expires_at && new Date(story.expires_at).getTime() <= now) return false;
  return true;
}

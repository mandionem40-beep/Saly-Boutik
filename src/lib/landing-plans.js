import { planLimits } from "@/lib/plan-limits";

// Fonctionnalités communes à tous les forfaits (réellement disponibles).
const COMMON_FEATURES = [
  "Panier et commande WhatsApp",
  "Message prérempli : produits, quantités et total",
  "Boutons WhatsApp, appel et localisation",
];

/** Liste de fonctionnalités d'un forfait, déduite de ses limites réelles. */
export function planFeatures(limits) {
  const features = [`Jusqu'à ${limits.products} produits`, `Jusqu'à ${limits.gallery} photos par produit`];
  features.push(limits.categories ? "Catégories de produits" : "Catalogue simple, sans catégories");
  if (limits.badges) features.push("Badges Promo sur les produits");
  if (limits.stats) features.push("Statistiques : visites, scans du QR Code, clics");
  return [...features, ...COMMON_FEATURES];
}

/**
 * Les 4 forfaits officiels : le gratuit (valeurs par défaut de la plateforme)
 * puis les forfaits actifs de la configuration, triés par prix. Les limites
 * affichées viennent de la grille officielle, jamais d'une valeur inventée.
 */
export function landingPlans(offers = []) {
  const free = planLimits(null);
  const paid = (offers || [])
    .filter((offer) => offer && offer.is_active !== false && Number(offer.price) > 0)
    .sort((a, b) => Number(a.price) - Number(b.price));

  const plans = [
    {
      key: "free",
      name: "Gratuit",
      price: 0,
      monthly: 0,
      featured: false,
      slug: "",
      cta: "Créer ma boutique gratuitement",
      limits: { products: free.max_products, gallery: free.max_gallery, categories: false, badges: false, stats: false },
    },
  ];

  paid.forEach((offer) => {
    const limits = planLimits(offer);
    plans.push({
      key: limits.tier || offer.slug,
      name: offer.name,
      price: Number(offer.price),
      monthly: Number(offer.monthly_price ?? 15000) || 0,
      featured: offer.is_featured === true,
      slug: offer.slug,
      cta: `Choisir ${offer.name}`,
      limits: {
        products: limits.max_products,
        gallery: limits.max_gallery,
        categories: limits.max_categories > 0,
        badges: limits.promo_badges === true,
        stats: limits.stats_enabled === true,
      },
    });
  });

  return plans.map((plan) => ({ ...plan, features: planFeatures(plan.limits) }));
}

// Configuration centrale des activités : terminologies, champs et affichage
// s'adaptent à la catégorie du commerce. Aucun libellé métier n'est codé dans
// les pages : tout part d'ici et reste surchargeable depuis l'administration.
import { formatMoney } from "@/lib/currencies";

export const CONTENT_TYPES = [
  { value: "product", label: "Produit", noun: "produits" },
  { value: "dish", label: "Plat / boisson", noun: "plats" },
  { value: "rental", label: "Bien à louer", noun: "locations" },
  { value: "vehicle", label: "Véhicule", noun: "véhicules" },
  { value: "service", label: "Prestation / service", noun: "prestations" },
  { value: "portfolio", label: "Réalisation / modèle", noun: "réalisations" },
];

export const CONTENT_TYPE_MAP = Object.fromEntries(CONTENT_TYPES.map((t) => [t.value, t]));

export const PRICE_UNITS = [
  { value: "unit", label: "À l'unité", suffix: "" },
  { value: "hour", label: "Par heure", suffix: "/heure" },
  { value: "day", label: "Par jour", suffix: "/jour" },
  { value: "night", label: "Par nuit", suffix: "/nuit" },
  { value: "week", label: "Par semaine", suffix: "/semaine" },
  { value: "month", label: "Par mois", suffix: "/mois" },
  { value: "custom", label: "Tarif personnalisé", suffix: "" },
];

export const PRICE_UNIT_MAP = Object.fromEntries(PRICE_UNITS.map((u) => [u.value, u]));

export const DISPLAY_MODES = [
  { value: "standard", label: "Grille standard" },
  { value: "compact", label: "Grille compacte" },
  { value: "premium", label: "Grille premium" },
  { value: "list", label: "Liste horizontale" },
  { value: "gallery", label: "Galerie visuelle" },
];

// Champs facultatifs proposés dans « Plus d'informations ».
export const FIELD_LABELS = {
  description: "Description",
  category: "Catégorie",
  unit: "Unité de prix",
  location: "Localisation",
  details: "Caractéristiques",
  duration: "Durée",
  conditions: "Conditions",
  deposit: "Caution",
  gallery: "Photos complémentaires",
};

const PRODUCT_FIELDS = ["category", "description", "gallery"];
const DISH_FIELDS = ["category", "description"];
const RENTAL_FIELDS = ["category", "unit", "location", "details", "conditions", "deposit", "gallery", "description"];
const VEHICLE_FIELDS = ["category", "unit", "details", "conditions", "deposit", "gallery", "description"];
const SERVICE_FIELDS = ["category", "duration", "location", "gallery", "description"];
const PORTFOLIO_FIELDS = ["category", "duration", "gallery", "description"];

const FIELDS_BY_TYPE = {
  product: PRODUCT_FIELDS,
  dish: DISH_FIELDS,
  rental: RENTAL_FIELDS,
  vehicle: VEHICLE_FIELDS,
  service: SERVICE_FIELDS,
  portfolio: PORTFOLIO_FIELDS,
};

const A = (key, label, item_type, section_label, cta_label, card_cta, manager_title, display, categories, detail_labels = [], unit) => ({
  key,
  label,
  item_type,
  section_label,
  cta_label,
  card_cta,
  manager_title,
  display,
  categories,
  detail_labels,
  ...(unit ? { unit } : {}),
});

export const ACTIVITIES = [
  A("commerce", "Commerce général", "product", "Nos produits", "Voir nos produits", "Commander", "Gestion de mes produits", "standard", ["Nouveautés", "Promotions", "Best-sellers"]),
  A("boutique", "Boutique de vêtements", "product", "Boutique", "Voir nos articles", "Commander", "Gestion de ma boutique", "standard", ["Homme", "Femme", "Enfant", "Chaussures", "Accessoires"]),
  A("electronique", "Électronique", "product", "Produits", "Découvrir nos produits", "Commander", "Gestion de mes produits", "compact", ["Téléphones", "Ordinateurs", "Accessoires", "Audio"]),
  A("restaurant", "Restaurant", "dish", "Menu", "Voir le menu", "Commander", "Gestion de mon menu", "list", ["Plats", "Entrées", "Boissons", "Desserts", "Menus"]),
  A("fastfood", "Fast-food", "dish", "Menu", "Commander", "Commander", "Gestion de mon menu", "standard", ["Burgers", "Pizzas", "Boissons", "Desserts"]),
  A("cafe", "Café / Pâtisserie", "dish", "Carte", "Découvrir la carte", "Commander", "Gestion de ma carte", "standard", ["Cafés", "Pâtisseries", "Boissons", "Salés"]),
  A("immobilier", "Immobilier", "rental", "Locations", "Voir les biens", "Demander une visite", "Gestion de mes biens", "list", ["Appartement", "Studio", "Maison", "Terrain", "Local commercial"], ["Chambres", "Personnes", "Surface"], "month"),
  A("location-appartements", "Location d'appartements", "rental", "Hébergements", "Voir les logements", "Réserver", "Gestion de mes logements", "premium", ["Appartement", "Studio", "Maison", "Chambre"], ["Chambres", "Personnes", "Surface"], "night"),
  A("location-voitures", "Location de voitures", "vehicle", "Véhicules", "Voir nos voitures", "Réserver", "Gestion de mes véhicules", "premium", ["Citadine", "SUV", "Berline", "Utilitaire"], ["Marque", "Transmission", "Places"], "day"),
  A("coiffure", "Coiffure / Barber", "portfolio", "Nos styles", "Voir nos réalisations", "Choisir ce style", "Gestion de mes styles", "gallery", ["Coupe", "Tresses", "Coloration", "Barbe", "Enfant"]),
  A("makeup", "Make-up", "portfolio", "Nos réalisations", "Voir les modèles", "Choisir ce modèle", "Gestion de mes réalisations", "gallery", ["Mariage", "Événementiel", "Naturel", "Cils"]),
  A("beaute", "Esthétique / Beauty", "service", "Prestations", "Découvrir les soins", "Prendre rendez-vous", "Gestion de mes prestations", "premium", ["Maquillage", "Ongles", "Cils", "Soins", "Épilation"]),
  A("photographe", "Photographe", "portfolio", "Portfolio", "Voir les réalisations", "Demander un devis", "Gestion de mon portfolio", "gallery", ["Mariage", "Portrait", "Événement", "Studio"]),
  A("services", "Prestataire de services", "service", "Nos services", "Découvrir nos services", "Demander un devis", "Gestion de mes services", "list", ["Plomberie", "Électricité", "Nettoyage", "Réparation", "Informatique"]),
  A("artisan", "Artisan", "portfolio", "Réalisations", "Voir mes travaux", "Commander", "Gestion de mes réalisations", "gallery", ["Bois", "Couture", "Bijoux", "Décoration"]),
  A("artiste", "Artiste / Créatif", "portfolio", "Mes œuvres", "Voir mes œuvres", "Me contacter", "Gestion de mes œuvres", "gallery", ["Peinture", "Sculpture", "Musique", "Photo", "Design"]),
  A("sport", "Salle de sport", "service", "Programmes", "Découvrir les offres", "Réserver une séance", "Gestion de mes programmes", "premium", ["Abonnements", "Cours", "Coaching", "Stages"]),
];

export const ACTIVITY_MAP = Object.fromEntries(ACTIVITIES.map((a) => [a.key, a]));

export function activityByKey(key) {
  return ACTIVITY_MAP[key] || ACTIVITY_MAP.commerce;
}

/** Activité résolue d'un commerce, avec les surcharges définies par l'admin. */
export function activityFor(business) {
  const base = activityByKey(business?.activity_category);
  const itemType = business?.item_type || base.item_type;
  return {
    ...base,
    item_type: itemType,
    fields: FIELDS_BY_TYPE[itemType] || PRODUCT_FIELDS,
    section_label: business?.section_label || base.section_label,
    cta_label: business?.cta_label || base.cta_label,
    noun: (CONTENT_TYPE_MAP[itemType] || CONTENT_TYPE_MAP.product).noun,
    price_required: itemType === "product" || itemType === "dish" || itemType === "rental" || itemType === "vehicle",
  };
}

/** Mode d'affichage : surcharge du commerce, sinon forfait, sinon catégorie. */
export function resolveDisplay(business, plan) {
  const chosen = business?.display_mode || plan?.card_layout;
  const valid = DISPLAY_MODES.some((d) => d.value === chosen);
  return valid ? chosen : activityFor(business).display;
}

export function priceSuffix(unit) {
  return (PRICE_UNIT_MAP[unit] || PRICE_UNIT_MAP.unit).suffix;
}

/** Prix affiché : unité, « à partir de », devis ou prix libre. */
export function priceLabel(product, currency) {
  if (product?.on_quote) return "Sur devis";
  if (product?.price === null || product?.price === undefined || product?.price === "") return "Prix sur demande";
  const value = `${formatMoney(product.price, currency)}${priceSuffix(product.price_unit)}`;
  return product?.price_from ? `À partir de ${value}` : value;
}

export function cardCta(product, activity) {
  if (product?.on_quote) return "Demander un devis";
  return activity?.card_cta || "Contacter";
}

/** Libellé du bouton de contact WhatsApp selon l'activité. */
export function waCtaLabel(product, activity) {
  const type = activity?.item_type || "product";
  if (product?.on_quote || type === "service") return "Demander un devis sur WhatsApp";
  if (type === "rental" || type === "vehicle") return "Réserver sur WhatsApp";
  if (type === "portfolio") return "Contacter sur WhatsApp";
  if (type === "dish") return "Commander sur WhatsApp";
  return "Commander sur WhatsApp";
}

export function detailChips(product) {
  return (product?.details || []).filter((d) => d && d.value).slice(0, 3);
}

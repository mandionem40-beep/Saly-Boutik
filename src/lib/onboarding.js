import { ACTIVITY_MAP, PRICE_UNITS } from "@/lib/activity-config";

// Les 8 étapes de l'assistant. L'étape 1 (compte) est gérée hors assistant.
export const STEPS = [
  { key: "account", label: "Mon compte" },
  { key: "business", label: "Mon commerce" },
  { key: "images", label: "Mes images" },
  { key: "colors", label: "Mes couleurs" },
  { key: "contacts", label: "Mes contacts" },
  { key: "socials", label: "Mes réseaux" },
  { key: "items", label: "Mes contenus" },
  { key: "preview", label: "Aperçu et forfait" },
];

export const TOTAL_STEPS = STEPS.length;

export const EMPTY_FORM = {
  name: "",
  tagline: "",
  description: "",
  category: "",
  activity_category: "",
  city: "",
  logo: "",
  cover_image: "",
  phone: "",
  whatsapp: "",
  address: "",
  maps_url: "",
  instagram: "",
  facebook: "",
  tiktok: "",
  snapchat: "",
  youtube: "",
  linkedin: "",
  telegram: "",
  messenger: "",
  pinterest: "",
  x_account: "",
  primary_color: "#E5242A",
  secondary_color: "#111111",
  accent_color: "#E5242A",
  background_color: "#FFFFFF",
  text_color: "#111111",
  button_color: "#E5242A",
  theme_preset: "saly",
};

export function businessForm(business) {
  if (!business) return { ...EMPTY_FORM };
  const form = { ...EMPTY_FORM };
  Object.keys(form).forEach((key) => {
    if (business[key] !== undefined && business[key] !== null && business[key] !== "") form[key] = business[key];
  });
  return form;
}

export const PRICE_UNIT_OPTIONS = PRICE_UNITS;

const ITEM_LABELS = {
  product: { name: "Nom du produit", price: "Prix", section: "Tes produits" },
  dish: { name: "Nom du plat", price: "Prix", section: "Ton menu" },
  rental: { name: "Nom du bien", price: "Tarif", section: "Tes locations" },
  vehicle: { name: "Nom du véhicule", price: "Tarif", section: "Tes véhicules" },
  service: { name: "Nom de la prestation", price: "Prix", section: "Tes prestations" },
  portfolio: { name: "Nom du modèle", price: "Prix", section: "Tes réalisations" },
};

export function itemTypeFor(activityKey) {
  return ACTIVITY_MAP[activityKey]?.item_type || "product";
}

export function itemLabels(activityKey) {
  return ITEM_LABELS[itemTypeFor(activityKey)] || ITEM_LABELS.product;
}

export function itemNeedsUnit(activityKey) {
  const type = itemTypeFor(activityKey);
  return type === "rental" || type === "vehicle";
}

export function itemAllowsQuote(activityKey) {
  const type = itemTypeFor(activityKey);
  return type === "service" || type === "portfolio";
}

/**
 * Bibliothèque d'applications proposées aux commerçants.
 * `kind` détermine le champ affiché dans l'éditeur et le lien généré.
 */
export const PLATFORMS = [
  { key: "whatsapp", label: "WhatsApp", kind: "whatsapp", placeholder: "77 123 45 67", hint: "Numéro WhatsApp du commerce" },
  { key: "whatsapp_business", label: "WhatsApp Business", kind: "whatsapp", placeholder: "77 123 45 67", hint: "Numéro WhatsApp Business" },
  { key: "phone", label: "Téléphone", kind: "tel", placeholder: "77 123 45 67" },
  { key: "email", label: "Email", kind: "email", placeholder: "contact@moncommerce.sn" },
  { key: "instagram", label: "Instagram", kind: "url", placeholder: "https://instagram.com/moncommerce" },
  { key: "tiktok", label: "TikTok", kind: "url", placeholder: "https://tiktok.com/@moncommerce" },
  { key: "facebook", label: "Facebook", kind: "url", placeholder: "https://facebook.com/moncommerce" },
  { key: "snapchat", label: "Snapchat", kind: "url", placeholder: "https://snapchat.com/add/moncommerce" },
  { key: "youtube", label: "YouTube", kind: "url", placeholder: "https://youtube.com/@moncommerce" },
  { key: "telegram", label: "Telegram", kind: "url", placeholder: "https://t.me/moncommerce" },
  { key: "messenger", label: "Messenger", kind: "url", placeholder: "https://m.me/moncommerce" },
  { key: "x", label: "X", kind: "url", placeholder: "https://x.com/moncommerce" },
  { key: "linkedin", label: "LinkedIn", kind: "url", placeholder: "https://linkedin.com/company/moncommerce" },
  { key: "pinterest", label: "Pinterest", kind: "url", placeholder: "https://pinterest.com/moncommerce" },
  { key: "maps", label: "Google Maps", kind: "maps", placeholder: "Adresse ou lien Google Maps" },
  { key: "website", label: "Site web", kind: "url", placeholder: "https://moncommerce.sn" },
  { key: "whatsapp_group", label: "Groupe WhatsApp", kind: "url", placeholder: "https://chat.whatsapp.com/..." },
  { key: "custom", label: "Autre lien", kind: "url", placeholder: "https://..." },
];

export const PLATFORM_BY_KEY = Object.fromEntries(PLATFORMS.map((p) => [p.key, p]));

// Anciens identifiants stockés sur les fiches existantes.
const LEGACY = { location: "maps", mail: "email", "whatsapp-business": "whatsapp_business" };

export function platformOf(link) {
  const raw = String(link?.platform || link?.icon || "custom");
  const key = LEGACY[raw] || raw;
  return PLATFORM_BY_KEY[key] || PLATFORM_BY_KEY.custom;
}

export function platformKey(link) {
  return platformOf(link).key;
}

/** Valeur initiale d'un lien vide, pour l'éditeur. */
export function emptyLink(key) {
  const platform = PLATFORM_BY_KEY[key] || PLATFORM_BY_KEY.custom;
  return { platform: platform.key, label: platform.label, url: "", icon: platform.key, active: true, order: 0 };
}

/** Valeur déjà enregistrée sur la fiche pour cette application. */
export function storedValue(business, key) {
  if (!business) return "";
  if (key === "maps") return business.maps_url || "";
  if (key === "x") return business.x_account || "";
  return business[key] || "";
}

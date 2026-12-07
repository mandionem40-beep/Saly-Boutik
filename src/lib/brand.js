// Identité officielle Saly Boutik — une seule source pour tout le site.
const LOGO =
  "https://base44.app/api/apps/6b01b765c3a1aa836ab0f75a/files/mp/public/6b01b765c3a1aa836ab0f75a/d2bd53112cee8ad59af4efd03068e3bf_sally-boutik-logo.png";
const ICON = "https://media.base44.com/images/public/6b01b765c3a1aa836ab0f75a/f09133d935b24b9dc1c99920a56859b6_generated_image.png";

export const BRAND = {
  name: "Saly Boutik",
  slogan: "Ta boutique en une page.",
  description:
    "Crée facilement ta boutique en ligne. Présente tes produits, tes prix, tes contacts et tes réseaux sociaux dans une seule page, partageable par lien et QR code.",
  red: "#E5242A",
  redDark: "#C81D23",
  black: "#111111",
  white: "#FFFFFF",
  siteUrl: import.meta.env.VITE_SITE_URL || "https://salyboutik.vercel.app",
  logo: LOGO,
  logoLarge: LOGO,
  cover: LOGO,
  icon: ICON,
  icon192: ICON,
  icon512: ICON,
};

// Identité officielle Saly Boutik — une seule source pour tout le site.
const LOGO =
  "https://base44.app/api/apps/6b01b765c3a1aa836ab0f75a/files/mp/public/6b01b765c3a1aa836ab0f75a/d2bd53112cee8ad59af4efd03068e3bf_sally-boutik-logo.png";
// Icône hébergée sur le site (sac rouge en volume + S blanc épais) : rapide et toujours disponible.
const ICON = "/icons/mark.png?v=6";
const SITE_URL = import.meta.env.VITE_SITE_URL || "https://salyboutok.vercel.app";
// Image des aperçus de lien (WhatsApp, Facebook…) : l'icône rouge officielle.
const OG_IMAGE = `${SITE_URL.replace(/\/$/, "")}/brand/og-saly-boutik.jpg?v=1`;

export const BRAND = {
  name: "Saly Boutik",
  slogan: "Ta boutique en une page.",
  description:
    "Crée facilement ta boutique en ligne. Présente tes produits, tes prix, tes contacts et tes réseaux sociaux dans une seule page, partageable par lien et QR code.",
  red: "#E5242A",
  redDark: "#C81D23",
  black: "#111111",
  white: "#FFFFFF",
  siteUrl: SITE_URL,
  ogImage: OG_IMAGE,
  logo: LOGO,
  logoLarge: LOGO,
  cover: LOGO,
  icon: ICON,
  icon192: "/icons/icon-192.png?v=6",
  icon512: "/icons/icon-512.png?v=6",
};

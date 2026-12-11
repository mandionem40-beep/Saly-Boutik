import { cloudinaryIcon } from "@/lib/image-url";

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Balises « application » d'une boutique : nom sous l'icône, icône iPhone,
 * couleur de la barre d'état. Ajoutées à chaque page de la boutique pour
 * qu'elle s'installe comme sa propre application.
 */
export function shopAppHead(b) {
  if (!b) return { meta: [], links: [] };
  const name = String(b.name || "").trim();
  const icon = cloudinaryIcon(b.logo, 180) || "/icons/apple-touch-icon.png?v=6";
  const meta = [{ name: "apple-mobile-web-app-title", content: name.slice(0, 30) }];
  const theme = b.theme?.primary || b.primary_color;
  if (HEX.test(theme || "")) meta.push({ name: "theme-color", content: theme });
  return {
    meta,
    links: [{ rel: "apple-touch-icon", sizes: "180x180", href: icon }],
  };
}

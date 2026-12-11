// Palettes intelligentes de la vitrine : teintes douces dérivées de la marque
// (ou de la photo d'un produit) qui restent toujours lisibles sur le fond.
// Utilisées par le fond vivant et l'ambiance des fiches produits.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function hexToHsl(hex) {
  const m = String(hex || "").replace("#", "");
  const full =
    m.length === 3
      ? m
          .split("")
          .map((c) => c + c)
          .join("")
      : m;
  if (!/^[0-9a-f]{6}$/i.test(full)) return { h: 0, s: 0, l: 1 };
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h: h * 360, s, l };
}

export function hsl(h, s, l, a = 1) {
  const hh = ((h % 360) + 360) % 360;
  return `hsla(${hh.toFixed(1)}, ${(clamp(s, 0, 1) * 100).toFixed(1)}%, ${(clamp(l, 0, 1) * 100).toFixed(1)}%, ${a})`;
}

export const isDark = (hex) => hexToHsl(hex).l < 0.42;

/**
 * Teintes d'ambiance : couleurs de marque adoucies, harmonisées (analogues et
 * complémentaire discrète) et ramenées à une luminosité qui garde le texte lisible.
 */
export function ambientTints(colors, background = "#FFFFFF") {
  const dark = isDark(background);
  const list = (colors || [])
    .filter(Boolean)
    .map(hexToHsl)
    .filter((c) => c.s > 0.08);
  const base = list[0] || { h: 210, s: 0.5, l: 0.5 };
  const seeds =
    list.length >= 3
      ? list.slice(0, 3)
      : [base, { ...base, h: base.h + 28 }, { ...base, h: base.h - 34 }, ...list.slice(1)].slice(0, 3);
  return seeds.map((c, i) => {
    const s = clamp(c.s * 0.85 + 0.18, 0.4, 0.85);
    const l = dark ? clamp(0.32 + i * 0.05, 0.28, 0.45) : clamp(0.74 + i * 0.03, 0.72, 0.84);
    return { h: c.h, s, l, css: hsl(c.h, s, l, dark ? 0.6 : 0.9) };
  });
}

/** Fond de fiche produit légèrement teinté par la couleur dominante de la photo. */
export function productAmbient(hex, background = "#FFFFFF") {
  if (!hex) return null;
  const c = hexToHsl(hex);
  if (c.s < 0.1) return null;
  const dark = isDark(background);
  const s = clamp(c.s * 0.6 + 0.1, 0.2, 0.6);
  return {
    glow: hsl(c.h, clamp(c.s, 0.35, 0.85), dark ? 0.45 : 0.62, dark ? 0.35 : 0.32),
    wash: hsl(c.h, s, dark ? 0.16 : 0.95, 1),
    soft: hsl(c.h + 18, s, dark ? 0.22 : 0.9, 0.9),
    accent: hsl(c.h, clamp(c.s, 0.45, 0.9), dark ? 0.62 : 0.42, 1),
  };
}

const colorCache = new Map();
/** Couleur dominante (chromatique) d'une photo, calculée dans le navigateur et mémorisée. */
export async function dominantColor(url) {
  if (!url || typeof window === "undefined") return "";
  if (colorCache.has(url)) return colorCache.get(url);
  const job = (async () => {
    try {
      const [{ colorsFromImages }, { optimizedImage }] = await Promise.all([
        import("@/lib/palette-from-image"),
        import("@/lib/image-url"),
      ]);
      const list = await colorsFromImages([optimizedImage(url, { width: 160 })], 2);
      return list[0] || "";
    } catch {
      return "";
    }
  })();
  colorCache.set(url, job);
  return job;
}

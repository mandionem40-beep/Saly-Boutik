// Moteur universel de palettes : à partir des couleurs réellement extraites
// du logo et de la couverture, il construit plusieurs identités visuelles
// cohérentes avec la marque, adaptées à l'activité et vérifiées en contraste.
// Utilisé par l'espace commerçant, l'assistant de création et l'administration.

export const GENERATED_PRESET = "sur-mesure";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function toRgb(value) {
  const clean = String(value || "").replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return { r: 17, g: 17, b: 17 };
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

const hex = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");

function rgbToHex(r, g, b) {
  return `#${hex(r)}${hex(g)}${hex(b)}`.toUpperCase();
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h: h * 360, s, l };
}

function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let rgb = [0, 0, 0];
  if (hp < 1) rgb = [c, x, 0];
  else if (hp < 2) rgb = [x, c, 0];
  else if (hp < 3) rgb = [0, c, x];
  else if (hp < 4) rgb = [0, x, c];
  else if (hp < 5) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  const m = l - c / 2;
  return rgbToHex((rgb[0] + m) * 255, (rgb[1] + m) * 255, (rgb[2] + m) * 255);
}

const parse = (value) => {
  const { r, g, b } = toRgb(value);
  return { ...rgbToHsl(r, g, b), r, g, b };
};

const toHex = (color) => rgbToHex(color.r, color.g, color.b);

const withSL = (value, s, l) => {
  const c = parse(value);
  return hslToHex(c.h, clamp(s, 0, 1), clamp(l, 0.02, 0.98));
};

const shiftHue = (value, deg, s, l) => {
  const c = parse(value);
  return hslToHex(c.h + deg, clamp(s, 0, 1), clamp(l, 0.02, 0.98));
};

const mix = (value, target, amount) => {
  const a = toRgb(value);
  const b = toRgb(target);
  return rgbToHex(a.r + (b.r - a.r) * amount, a.g + (b.g - a.g) * amount, a.b + (b.b - a.b) * amount);
};

const tint = (value, amount) => mix(value, "#FFFFFF", clamp(amount, 0, 1));

const channel = (v) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export function luminance(value) {
  const { r, g, b } = toRgb(value);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// Rapport de contraste WCAG entre deux couleurs (1 à 21).
export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

// Éclaircit ou assombrit une couleur jusqu'à obtenir le contraste demandé,
// sans jamais sortir de sa teinte d'origine.
function ensureContrast(color, background, min = 4.5) {
  if (contrastRatio(color, background) >= min) return color;
  const goDark = luminance(background) > 0.32;
  let current = parse(color);
  for (let i = 0; i < 34; i += 1) {
    current = parse(
      hslToHex(current.h, current.s, clamp(current.l + (goDark ? -0.03 : 0.03), 0.03, 0.97))
    );
    if (contrastRatio(toHex(current), background) >= min) break;
  }
  return toHex(current);
}

// Un bouton doit rester lisible (texte clair ou foncé) et se détacher du fond.
function buttonTone(color, background) {
  const darkBackground = luminance(background) < 0.3;
  let current = parse(color);
  for (let i = 0; i < 34; i += 1) {
    const value = toHex(current);
    const readable = contrastRatio(value, "#FFFFFF") >= 3.2 || contrastRatio(value, "#111111") >= 4.5;
    const visible = contrastRatio(value, background) >= 1.45;
    if (readable && visible) return value;
    current = parse(
      hslToHex(
        current.h,
        Math.max(current.s, 0.4),
        clamp(current.l + (darkBackground ? 0.03 : -0.03), 0.1, 0.92)
      )
    );
  }
  return withSL(color, 0.55, darkBackground ? 0.62 : 0.32);
}

const MOODS = {
  warm: { tint: 0.935, cream: "#FDF7F0" },
  soft: { tint: 0.955, cream: "#FBF7FA" },
  elegant: { tint: 0.972, cream: "#FAF8F5" },
  contrast: { tint: 0.955, cream: "#F7F9FC" },
  sober: { tint: 0.975, cream: "#F8F9FA" },
  bold: { tint: 0.925, cream: "#FFF6F2" },
  balanced: { tint: 0.945, cream: "#FAFAFA" },
};

const ACTIVITY_MOOD = {
  commerce: "balanced",
  boutique: "elegant",
  electronique: "contrast",
  restaurant: "warm",
  fastfood: "bold",
  cafe: "warm",
  immobilier: "sober",
  "location-appartements": "sober",
  "location-voitures": "contrast",
  coiffure: "elegant",
  makeup: "soft",
  beaute: "soft",
  photographe: "sober",
  services: "sober",
  artisan: "warm",
  sport: "bold",
};

const ACTIVITY_HUES = {
  commerce: 0,
  boutique: 268,
  electronique: 212,
  restaurant: 18,
  fastfood: 8,
  cafe: 26,
  immobilier: 208,
  "location-appartements": 204,
  "location-voitures": 216,
  coiffure: 300,
  makeup: 332,
  beaute: 320,
  photographe: 250,
  services: 218,
  artisan: 28,
  sport: 145,
};

const KEYWORD_MOODS = [
  [/(mode|v[eê]tement|pr[eê]t|fashion|textile)/i, "elegant"],
  [/(cosm|beaut|soin|parfum)/i, "soft"],
  [/([eé]lectron|tech|informat|t[eé]l[eé]phone|gadget)/i, "contrast"],
  [/(resto|restaurant|aliment|cuisine|traiteur|fast|food|p[âa]tiss|boulang)/i, "warm"],
  [/(d[eé]co|maison|meuble|artisan|fleur)/i, "elegant"],
  [/(service|conseil|agence|immobil|sant[eé]|juridique)/i, "sober"],
  [/(sport|fitness|gym|coach)/i, "bold"],
];

function moodKey(activity) {
  const key = String(activity || "").trim().toLowerCase();
  if (ACTIVITY_MOOD[key]) return ACTIVITY_MOOD[key];
  const found = KEYWORD_MOODS.find(([regex]) => regex.test(key));
  return found ? found[1] : "balanced";
}

function defaultHue(activity) {
  const key = String(activity || "").trim().toLowerCase();
  return ACTIVITY_HUES[key] ?? 358;
}

// Couleurs de marque déduites des couleurs extraites : teinte dominante,
// variantes claire, sombre et profonde, et accent tiré d'une seconde teinte.
function brandBase(colors, activity, seed) {
  const list = (colors || [])
    .filter(Boolean)
    .map((value) => ({ value, ...parse(value) }))
    .filter((c) => c.s > 0.08 || c.l < 0.35);
  const chromatic = list.filter((c) => c.s > 0.18 && c.l > 0.08 && c.l < 0.93);
  const pool = chromatic.length ? chromatic : list;
  const start = pool.length ? seed % pool.length : 0;
  const ordered = pool.length ? pool.map((_, i) => pool[(i + start) % pool.length]) : [];
  const anchor = ordered[0];

  const hue = anchor ? anchor.h : defaultHue(activity);
  const sat = anchor ? clamp(anchor.s, 0.42, 0.92) : 0.68;
  const accentSource = ordered.find((c) => Math.abs(c.h - hue) > 22) || null;
  const accentHue = accentSource ? accentSource.h : hue + 18;

  return {
    hue,
    sat,
    primary: hslToHex(hue, sat, 0.45),
    dark: hslToHex(hue, sat, 0.18),
    deep: hslToHex(hue, clamp(sat, 0.3, 0.78), 0.1),
    accent: hslToHex(accentHue, accentSource ? clamp(accentSource.s, 0.35, 0.9) : sat, 0.5),
  };
}

const ARCHETYPES = [
  {
    key: "signature",
    label: "Signature",
    build: (b, m, j) => ({
      primary: withSL(b.primary, b.sat, 0.46),
      secondary: b.dark,
      accent: b.accent,
      background: tint(b.primary, m.tint - j),
      text: "#111111",
      button_color: withSL(b.primary, b.sat, 0.44),
    }),
  },
  {
    key: "contraste",
    label: "Contraste",
    build: (b) => ({
      primary: withSL(b.primary, b.sat, 0.2),
      secondary: b.primary,
      accent: b.accent,
      background: "#FFFFFF",
      text: "#111111",
      button_color: withSL(b.primary, b.sat, 0.22),
    }),
  },
  {
    key: "elegante",
    label: "Élégante",
    build: (b, m) => ({
      primary: withSL(b.primary, clamp(b.sat, 0.4, 0.8), 0.34),
      secondary: "#1F1F1F",
      accent: withSL(b.accent, clamp(b.sat * 0.7, 0.25, 0.6), 0.44),
      background: m.cream,
      text: "#171717",
      button_color: withSL(b.primary, clamp(b.sat, 0.45, 0.85), 0.32),
    }),
  },
  {
    key: "moderne",
    label: "Moderne",
    build: (b, m, j) => ({
      primary: withSL(b.primary, b.sat, 0.48),
      secondary: withSL(b.primary, b.sat * 0.9, 0.24),
      accent: shiftHue(b.accent, 12, clamp(b.sat + 0.08, 0, 0.95), 0.52),
      background: tint(b.primary, 0.966 - j),
      text: "#0F172A",
      button_color: withSL(b.primary, b.sat, 0.46),
    }),
  },
  {
    key: "minimaliste",
    label: "Minimaliste",
    build: (b) => ({
      primary: withSL(b.primary, clamp(b.sat, 0.3, 0.7), 0.28),
      secondary: "#111111",
      accent: withSL(b.accent, clamp(b.sat, 0.3, 0.7), 0.62),
      background: "#FFFFFF",
      text: "#111111",
      button_color: "#111111",
    }),
  },
  {
    key: "premium",
    label: "Premium",
    build: (b) => ({
      primary: withSL(b.primary, b.sat, 0.66),
      secondary: withSL(b.accent, clamp(b.sat, 0.3, 0.75), 0.7),
      accent: withSL(b.accent, clamp(b.sat, 0.35, 0.8), 0.68),
      background: b.deep,
      text: "#FFFFFF",
      button_color: withSL(b.primary, clamp(b.sat, 0.5, 0.9), 0.56),
    }),
  },
  {
    key: "audacieuse",
    label: "Audacieuse",
    build: (b, m, j) => ({
      primary: withSL(b.primary, clamp(b.sat + 0.1, 0, 0.95), 0.42),
      secondary: b.dark,
      accent: shiftHue(b.accent, 26, clamp(b.sat + 0.12, 0, 0.95), 0.5),
      background: tint(b.primary, m.tint - 0.02 + j),
      text: "#111111",
      button_color: withSL(b.primary, clamp(b.sat + 0.08, 0, 0.95), 0.4),
    }),
  },
  {
    key: "douce",
    label: "Douce",
    build: (b, m) => ({
      primary: withSL(b.primary, clamp(b.sat * 0.85, 0.3, 0.8), 0.5),
      secondary: withSL(b.primary, clamp(b.sat * 0.7, 0.25, 0.6), 0.26),
      accent: tint(b.accent, 0.3),
      background: tint(b.primary, Math.min(0.96, m.tint + 0.015)),
      text: "#1F1F1F",
      button_color: withSL(b.primary, clamp(b.sat * 0.9, 0.4, 0.85), 0.44),
    }),
  },
];

const MOOD_LABELS = {
  warm: { signature: "Chaleureuse", elegante: "Terroir", premium: "Généreuse", douce: "Cocooning" },
  soft: { signature: "Douce", elegante: "Délicate", audacieuse: "Éclatante", douce: "Pastel" },
  elegant: { signature: "Élégante", minimaliste: "Épurée", contraste: "Distinguée" },
  contrast: { moderne: "Technique", contraste: "Net", audacieuse: "Énergique", premium: "Nocturne" },
  sober: { signature: "Professionnelle", contraste: "Sobre", moderne: "Claire", elegante: "Institutionnelle" },
  bold: { signature: "Vibrante", moderne: "Sportive", audacieuse: "Percutante" },
  balanced: {},
};

function labelFor(archetype, mood) {
  return (MOOD_LABELS[mood] || {})[archetype.key] || archetype.label;
}

// Ne garde que les clés du thème (ni libellé, ni pastilles d'aperçu).
export function themeFromPalette(palette) {
  return {
    preset: palette.preset,
    primary: palette.primary,
    secondary: palette.secondary,
    accent: palette.accent,
    background: palette.background,
    text: palette.text,
    button_color: palette.button_color,
    button_style: palette.button_style,
  };
}

/**
 * Construit 6 palettes à partir des couleurs de la marque.
 * `seed` change réellement les propositions sans quitter l'identité visuelle.
 */
export function buildPalettes(colors, seed = 0, options = {}) {
  const opts = typeof options === "string" ? { buttonStyle: options } : options || {};
  const buttonStyle = opts.buttonStyle || "filled";
  const activity = opts.activity || "";
  const moodName = moodKey(activity);
  const mood = MOODS[moodName] || MOODS.balanced;
  const brand = brandBase(colors, activity, seed);
  const jitter = (seed % 3) * 0.01;
  // Chaque nouveau tirage décale aussi les nuances : toutes les cartes
  // changent réellement, sans jamais quitter la teinte de la marque.
  const lift = ((seed % 4) - 1.5) * 0.032;
  const backgroundShift = ((seed % 3) - 1) * 0.012;
  const lifted = (value, amount) => {
    const c = parse(value);
    return hslToHex(c.h, c.s, clamp(c.l + amount, 0.03, 0.97));
  };
  const start = ((seed % ARCHETYPES.length) + ARCHETYPES.length) % ARCHETYPES.length;

  return Array.from({ length: 6 }, (_, index) => {
    const archetype = ARCHETYPES[(start + index) % ARCHETYPES.length];
    const generated = archetype.build(brand, mood, jitter);
    const built = {
      ...generated,
      primary: lifted(generated.primary, lift),
      secondary: lifted(generated.secondary, lift * 0.35),
      accent: lifted(generated.accent, lift * 0.7),
      background: lifted(generated.background, backgroundShift),
    };
    const background = built.background;

    // Contraste vérifié avant proposition : lisibilité jamais sacrifiée.
    const palette = {
      primary: ensureContrast(built.primary, background, 2.6),
      secondary: built.secondary,
      accent: ensureContrast(built.accent, background, 2.4),
      background,
      text: ensureContrast(built.text, background, 5.5),
      button_color: buttonTone(built.button_color, background),
    };

    return {
      ...palette,
      key: archetype.key,
      label: labelFor(archetype, moodName),
      preset: GENERATED_PRESET,
      button_style: buttonStyle,
      swatches: [palette.primary, palette.secondary, palette.accent, palette.background, palette.button_color],
    };
  });
}

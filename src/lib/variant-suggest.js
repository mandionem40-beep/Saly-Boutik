// Suggestions intelligentes de variantes : à partir du nom, de la catégorie,
// de la description du produit et de l'activité de la boutique, on propose les
// options adaptées (tailles, pointures, capacités, contenances…) avec leurs
// valeurs courantes au Sénégal. Les couleurs peuvent aussi être lues sur la
// photo du produit, comme les palettes de la vitrine. Module pur.
import { COLOR_PRESETS, parseValues } from "@/lib/variants";

const norm = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const has = (text, words) => words.some((word) => new RegExp(`(^|[^a-z])${word}`, "i").test(text));

const COLORS_FASHION = ["Noir", "Blanc", "Beige", "Bleu", "Rouge", "Rose", "Vert", "Marron"];

// Chaque famille : mots déclencheurs, puis options proposées.
const FAMILIES = [
  {
    key: "kids",
    label: "Vêtements enfant",
    words: ["enfant", "bebe", "bambin", "fille", "garcon", "kids", "baby"],
    unless: ["chaussure", "basket", "sandale", "pointure"],
    options: [
      { name: "Âge", type: "size", values: ["0-3 mois", "3-6 mois", "6-12 mois", "1-2 ans", "2-4 ans", "4-6 ans", "6-8 ans", "8-10 ans", "10-12 ans"] },
      { name: "Couleur", type: "color", values: COLORS_FASHION.slice(0, 6) },
    ],
  },
  {
    key: "kids_shoes",
    label: "Chaussures enfant",
    words: ["chaussure", "basket", "sandale", "botte", "babouche", "claquette", "sneaker"],
    all: ["enfant", "bebe", "fille", "garcon", "kids"],
    options: [
      { name: "Pointure", type: "size", values: ["20", "22", "24", "26", "28", "30", "32", "34", "35"] },
      { name: "Couleur", type: "color", values: ["Noir", "Blanc", "Rose", "Bleu"] },
    ],
  },
  {
    key: "shoes",
    label: "Chaussures",
    words: ["chaussure", "basket", "sneaker", "sandale", "talon", "escarpin", "mocassin", "botte", "babouche", "claquette", "tapette", "derby", "mule", "espadrille", "pointure"],
    options: [
      { name: "Pointure", type: "size", values: ["37", "38", "39", "40", "41", "42", "43", "44", "45"] },
      { name: "Couleur", type: "color", values: ["Noir", "Blanc", "Marron", "Beige"] },
    ],
  },
  {
    key: "clothing",
    label: "Vêtements",
    words: ["robe", "chemise", "t-shirt", "tshirt", "tee", "pantalon", "jean", "veste", "boubou", "tenue", "ensemble", "jupe", "abaya", "costume", "pull", "sweat", "hoodie", "short", "polo", "body", "kaftan", "caftan", "djellaba", "tunique", "blouse", "maillot", "jogging", "survetement", "lingerie", "pyjama", "vetement", "habit", "taille"],
    options: [
      { name: "Taille", type: "size", values: ["S", "M", "L", "XL", "XXL"] },
      { name: "Couleur", type: "color", values: COLORS_FASHION },
    ],
  },
  {
    key: "fabric",
    label: "Tissus",
    words: ["tissu", "wax", "bazin", "getzner", "voile", "soie", "lin", "pagne", "brode"],
    options: [
      { name: "Longueur", type: "text", values: ["3 yards", "6 yards", "1 mètre", "2 mètres", "3 mètres"] },
      { name: "Couleur", type: "color", values: ["Blanc", "Bleu", "Doré", "Vert", "Violet", "Marron"] },
    ],
  },
  {
    key: "phone",
    label: "Téléphones et tablettes",
    words: ["telephone", "smartphone", "iphone", "samsung", "galaxy", "tecno", "infinix", "xiaomi", "redmi", "itel", "tablette", "ipad", "pixel"],
    options: [
      { name: "Capacité", type: "text", values: ["64 Go", "128 Go", "256 Go", "512 Go"] },
      { name: "Couleur", type: "color", values: ["Noir", "Blanc", "Bleu", "Argent", "Doré"] },
    ],
  },
  {
    key: "computer",
    label: "Ordinateurs",
    words: ["ordinateur", "laptop", "pc", "macbook", "portable", "notebook", "imprimante"],
    options: [
      { name: "Mémoire", type: "text", values: ["8 Go RAM", "16 Go RAM", "32 Go RAM"] },
      { name: "Stockage", type: "text", values: ["256 Go SSD", "512 Go SSD", "1 To SSD"] },
    ],
  },
  {
    key: "jewelry",
    label: "Bijoux",
    words: ["bague", "collier", "bracelet", "boucle", "chaine", "pendentif", "bijou", "alliance", "gourmette"],
    options: [
      { name: "Matière", type: "text", values: ["Or", "Argent", "Plaqué or", "Acier"] },
      { name: "Taille", type: "size", values: ["50", "52", "54", "56", "58", "60"] },
    ],
  },
  {
    key: "hair",
    label: "Mèches et perruques",
    words: ["meche", "perruque", "tissage", "lace", "closure", "frontal", "cheveux", "extension"],
    options: [
      { name: "Longueur", type: "size", values: ['12"', '14"', '16"', '18"', '20"', '24"', '28"'] },
      { name: "Couleur", type: "text", values: ["Noir naturel (1B)", "Brun (4)", "Blond (613)", "Ombré"] },
    ],
  },
  {
    key: "perfume",
    label: "Parfums",
    words: ["parfum", "eau de toilette", "oud", "musc", "fragrance", "deodorant", "brume"],
    options: [{ name: "Contenance", type: "text", values: ["30 ml", "50 ml", "100 ml", "200 ml"] }],
  },
  {
    key: "incense",
    label: "Encens",
    words: ["encens", "thiouraye", "chouraye", "gongo", "lakhass", "bakhour"],
    options: [{ name: "Format", type: "text", values: ["Petit pot", "Moyen pot", "Grand pot", "Sachet"] }],
  },
  {
    key: "cosmetic",
    label: "Soins et cosmétiques",
    words: ["creme", "lait", "serum", "savon", "huile", "gel", "shampoing", "shampooing", "karite", "lotion", "gommage", "masque", "pommade", "beurre", "baume", "soin"],
    unless: ["boisson", "jus"],
    options: [{ name: "Contenance", type: "text", values: ["50 ml", "100 ml", "250 ml", "500 ml", "1 L"] }],
  },
  {
    key: "drink",
    label: "Boissons et jus",
    words: ["jus", "bissap", "bouye", "gingembre", "ditakh", "boisson", "soda", "the", "cafe", "nectar", "sirop", "eau"],
    options: [
      { name: "Contenance", type: "text", values: ["25 cl", "33 cl", "50 cl", "1 L", "1.5 L"] },
      { name: "Goût", type: "text", values: ["Bissap", "Bouye", "Gingembre", "Ditakh", "Tamarin"] },
    ],
  },
  {
    key: "bulk",
    label: "Alimentation en gros",
    words: ["riz", "sucre", "farine", "mil", "mais", "arachide", "oignon", "pomme de terre", "lait en poudre", "cereale", "huile", "pate"],
    options: [{ name: "Conditionnement", type: "text", values: ["1 kg", "5 kg", "10 kg", "25 kg", "50 kg"] }],
  },
  {
    key: "dish",
    label: "Plats",
    words: ["plat", "thieb", "yassa", "mafe", "dibi", "poulet", "poisson", "burger", "pizza", "chawarma", "shawarma", "sandwich", "menu", "brochette", "grillade", "salade", "riz au", "tieb"],
    options: [
      { name: "Portion", type: "size", values: ["Petite", "Moyenne", "Grande"] },
      { name: "Accompagnement", type: "text", values: ["Frites", "Riz", "Attiéké", "Salade"] },
    ],
  },
  {
    key: "bag",
    label: "Sacs et accessoires",
    words: ["sac", "pochette", "portefeuille", "valise", "ceinture", "casquette", "chapeau", "lunette", "montre", "foulard", "echarpe"],
    options: [
      { name: "Couleur", type: "color", values: ["Noir", "Marron", "Beige", "Blanc", "Rouge"] },
      { name: "Modèle", type: "text", values: ["Classique", "Petit modèle", "Grand modèle"] },
    ],
  },
];

// Activité de la boutique → famille proposée par défaut.
const BY_ACTIVITY = {
  boutique: "clothing",
  fastfood: "dish",
  cafe: "drink",
  mode: "clothing",
  vetements: "clothing",
  chaussures: "shoes",
  electronique: "phone",
  telephonie: "phone",
  informatique: "computer",
  cosmetique: "cosmetic",
  beaute: "cosmetic",
  parfumerie: "perfume",
  restaurant: "dish",
  restauration: "dish",
  boissons: "drink",
  grossiste: "bulk",
  alimentation: "bulk",
  bijouterie: "jewelry",
  coiffure: "hair",
  tissus: "fabric",
};

function build(family, reason) {
  return {
    key: family.key,
    label: family.label,
    reason,
    options: family.options.map((option) => ({
      name: option.name,
      type: option.type,
      values: parseValues(option.values.join(","), option.type),
    })),
  };
}

/**
 * Propositions de variantes pour un produit, de la plus probable à la moins
 * probable (3 au maximum).
 */
export function suggestVariants({ name = "", category = "", description = "", activity = "" } = {}) {
  const main = norm(`${name} ${category}`);
  const extra = norm(description);
  const found = [];
  const add = (family, reason) => {
    if (family && !found.some((f) => f.key === family.key)) found.push(build(family, reason));
  };

  FAMILIES.forEach((family) => {
    if (family.unless && has(main, family.unless)) return;
    if (family.all && !has(main, family.all)) return;
    if (has(main, family.words)) add(family, "D'après le nom du produit");
  });
  // Chaussures enfant trouvées : la grille adulte n'est pas proposée en plus.
  if (found.some((f) => f.key === "kids_shoes")) {
    const i = found.findIndex((f) => f.key === "shoes");
    if (i >= 0) found.splice(i, 1);
  }
  FAMILIES.forEach((family) => {
    if (family.unless && has(main + extra, family.unless)) return;
    if (family.all && !has(main + extra, family.all)) return;
    if (has(extra, family.words)) add(family, "D'après la description");
  });
  const byActivity = BY_ACTIVITY[norm(activity).replace(/\s+/g, "")];
  if (byActivity) add(FAMILIES.find((f) => f.key === byActivity), "D'après l'activité de ta boutique");

  return found.slice(0, 3);
}

/** Valeurs proposées pour une option déjà créée (ex. « Pointure »). */
export function suggestValuesFor(optionName, context = {}) {
  const target = norm(optionName);
  const kits = [...suggestVariants(context), ...FAMILIES.map((f) => build(f, ""))];
  for (const kit of kits) {
    const option = kit.options.find((o) => norm(o.name) === target);
    if (option) return option.values;
  }
  return [];
}

function hexToRgb(hex) {
  const value = String(hex || "").replace("#", "");
  const n = parseInt(value.length === 3 ? value.replace(/(.)/g, "$1$1") : value, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Couleurs du produit lues sur sa photo (dominantes), traduites en noms de
 * couleurs connus (Noir, Rouge, Doré…), sans doublon.
 */
export function namedColors(hexes) {
  const names = [];
  (hexes || []).forEach((hex) => {
    const [r, g, b] = hexToRgb(hex);
    let best = null;
    let bestDistance = Infinity;
    COLOR_PRESETS.forEach((preset) => {
      const [pr, pg, pb] = hexToRgb(preset.hex);
      const distance = (r - pr) ** 2 * 0.3 + (g - pg) ** 2 * 0.59 + (b - pb) ** 2 * 0.11;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = preset.name;
      }
    });
    if (best && !names.includes(best)) names.push(best);
  });
  return names;
}

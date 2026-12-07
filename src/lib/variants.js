// Variantes de produit : couleurs, tailles, options libres, disponibilités et
// prix par combinaison. Module pur (client + serveur) : aucune dépendance UI.

export const VARIANT_STATUSES = [
  { value: "in_stock", label: "Disponible", short: "Dispo", tone: "green" },
  { value: "low_stock", label: "Stock limité", short: "Limité", tone: "yellow" },
  { value: "on_order", label: "Sur commande", short: "Sur commande", tone: "blue" },
  { value: "out_of_stock", label: "Indisponible", short: "Indispo", tone: "gray" },
];

export const STATUS_VALUES = VARIANT_STATUSES.map((s) => s.value);
const PRECEDENCE = ["out_of_stock", "low_stock", "on_order", "in_stock"];

export const statusInfo = (value) =>
  VARIANT_STATUSES.find((s) => s.value === value) || VARIANT_STATUSES[0];

export const OPTION_TYPES = [
  { value: "color", label: "Couleurs" },
  { value: "size", label: "Tailles" },
  { value: "text", label: "Autre option" },
];

export const COLOR_PRESETS = [
  { name: "Noir", hex: "#111111" },
  { name: "Blanc", hex: "#FFFFFF" },
  { name: "Rouge", hex: "#E5242A" },
  { name: "Bleu", hex: "#1D4ED8" },
  { name: "Vert", hex: "#15803D" },
  { name: "Gris", hex: "#9CA3AF" },
  { name: "Beige", hex: "#E4D5B7" },
  { name: "Marron", hex: "#7C4A21" },
  { name: "Rose", hex: "#EC4899" },
  { name: "Jaune", hex: "#FACC15" },
  { name: "Orange", hex: "#F97316" },
  { name: "Violet", hex: "#7C3AED" },
  { name: "Bleu ciel", hex: "#38BDF8" },
  { name: "Doré", hex: "#C9A227" },
  { name: "Argent", hex: "#C0C4CC" },
];

export const SIZE_PRESETS = [
  { key: "clothing", label: "Vêtements", values: ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] },
  {
    key: "shoes",
    label: "Chaussures",
    values: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"],
  },
];

export const OPTION_NAME_PRESETS = [
  "Couleur",
  "Taille",
  "Pointure",
  "Matière",
  "Modèle",
  "Capacité",
  "Contenance",
  "Poids",
  "Parfum",
  "Goût",
  "Longueur",
  "Dimensions",
  "Version",
  "Configuration",
];

export const MAX_OPTIONS = 4;
export const MAX_VALUES = 40;

const cleanText = (value, max = 40) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const cleanHex = (value) => (/^#[0-9a-f]{6}$/i.test(String(value || "")) ? String(value) : "");
const cleanNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

export function hexFor(label) {
  const found = COLOR_PRESETS.find((c) => c.name.toLowerCase() === String(label || "").toLowerCase());
  return found?.hex || "#C0C4CC";
}

/** Options nettoyées, prêtes à être enregistrées. */
export function normalizeOptions(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  return input
    .slice(0, MAX_OPTIONS)
    .map((option) => {
      const name = cleanText(option?.name, 24);
      if (!name || seen.has(name.toLowerCase())) return null;
      seen.add(name.toLowerCase());
      const type = ["color", "size", "text"].includes(option?.type) ? option.type : "text";
      const labels = new Set();
      const values = (Array.isArray(option?.values) ? option.values : [])
        .slice(0, MAX_VALUES)
        .map((value) => {
          const label = cleanText(value?.label, 30);
          if (!label || labels.has(label.toLowerCase())) return null;
          labels.add(label.toLowerCase());
          return {
            label,
            hex: type === "color" ? cleanHex(value?.hex) || hexFor(label) : "",
            status: STATUS_VALUES.includes(value?.status) ? value.status : "in_stock",
            price: cleanNumber(value?.price),
            stock: cleanNumber(value?.stock),
            image: String(value?.image || "").trim(),
            active: value?.active !== false,
          };
        })
        .filter(Boolean);
      return { name, type, values };
    })
    .filter((option) => option && option.values.length > 0);
}

export const comboKey = (labels) => (Array.isArray(labels) ? labels.join("|") : "");

/** Toutes les combinaisons possibles, dans l'ordre des options. */
export function combinationsOf(options) {
  const groups = (options || []).filter((o) => o.values?.length);
  if (!groups.length) return [];
  return groups.reduce(
    (rows, option) =>
      rows.flatMap((row) => option.values.map((value) => [...row, value.label])),
    [[]]
  );
}

/**
 * Combinaisons enregistrées, alignées sur les options actuelles : les
 * exceptions (prix, statut, stock) sont conservées par clé.
 */
export function syncCombinations(options, previous = []) {
  const byKey = new Map((Array.isArray(previous) ? previous : []).map((row) => [row?.key, row]));
  return combinationsOf(options).map((labels) => {
    const key = comboKey(labels);
    const existing = byKey.get(key) || {};
    return {
      key,
      label: labels.join(" / "),
      status: STATUS_VALUES.includes(existing.status) ? existing.status : "",
      price: cleanNumber(existing.price),
      stock: cleanNumber(existing.stock),
      active: existing.active !== false,
    };
  });
}

export const hasVariants = (product) =>
  product?.variants_enabled === true && (product?.variant_options || []).some((o) => o.values?.length);

/**
 * État réel d'une sélection : prix, disponibilité, visuel et libellé.
 * `selection` est un objet { nomOption: valeur }.
 */
export function resolveVariant({ options = [], combinations = [], selection = {}, basePrice = null }) {
  const groups = (options || []).filter((o) => o.values?.length);
  const missing = groups.filter((group) => !selection?.[group.name]).map((group) => group.name);
  const picked = groups.map((group) => ({
    name: group.name,
    type: group.type,
    value: (group.values || []).find((value) => value.label === selection?.[group.name]) || null,
  }));
  const key = groups.length ? groups.map((group) => selection?.[group.name] || "").join("|") : "";
  const combo = key ? (combinations || []).find((row) => row.key === key) || null : null;
  const derived =
    PRECEDENCE.find((status) => picked.some((entry) => entry.value?.status === status)) || "in_stock";
  const disabled = combo ? combo.active === false : false;
  const status = disabled ? "out_of_stock" : combo?.status || derived;
  const price = cleanNumber(combo?.price) ?? cleanNumber(basePrice);
  const image = picked.find((entry) => entry.value?.image)?.value?.image || "";

  return {
    key,
    label: picked.map((entry) => entry.value?.label).filter(Boolean).join(" / "),
    picked,
    combo,
    status,
    statusLabel: statusInfo(status).label,
    missing,
    complete: missing.length === 0,
    available: missing.length === 0 && !disabled && status !== "out_of_stock",
    price,
    image,
    details: picked
      .filter((entry) => entry.value)
      .map((entry) => ({ label: entry.name, value: entry.value.label })),
  };
}

/** Une valeur est-elle sélectionnable au regard des autres choix ? */
export function valueSelectable({ options, combinations, selection, optionName, label }) {
  const group = (options || []).find((o) => o.name === optionName);
  const value = group?.values?.find((v) => v.label === label);
  if (!value || value.active === false || value.status === "out_of_stock") return false;

  const others = (options || []).filter((o) => o.name !== optionName && o.values?.length);
  if (!others.length || !others.every((o) => selection?.[o.name]) || !combinations?.length) return true;

  const key = (options || [])
    .map((o) => (o.name === optionName ? label : selection?.[o.name] || ""))
    .join("|");
  const combo = combinations.find((row) => row.key === key);
  if (!combo) return true;
  if (combo.active === false) return false;
  return combo.status !== "out_of_stock";
}

/** Libellé court de la sélection, ajouté au panier et à la commande. */
export const variantLabel = (details) =>
  (details || []).map((detail) => detail.value).filter(Boolean).join(" / ");

/** Saisie rapide « Noir, Blanc, Rouge » → valeurs prêtes à l'emploi. */
export function parseValues(text, type = "text") {
  return String(text || "")
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, MAX_VALUES)
    .map((label) => ({
      label: label.slice(0, 30),
      hex: type === "color" ? hexFor(label) : "",
      status: "in_stock",
      price: null,
      stock: null,
      image: "",
      active: true,
    }));
}

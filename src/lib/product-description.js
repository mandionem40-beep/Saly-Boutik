// Lecture d'une description produit écrite librement par le commerçant :
// on reconnaît les rubriques habituelles (« Ce qu'il fait : », « Conseillé
// pour : », « Composition : », « Utilisation : », « Précautions : »…) pour les
// présenter en sections claires. Un texte sans rubrique reste un texte simple.

const KINDS = [
  { kind: "benefits", test: /(ce qu.?(il|elle|ils|elles) fai|bienfait|avantage|b[ée]n[ée]fice|r[ée]sultat|propri[ée]t[ée]|points? forts?|efficacit)/i, title: "Ce qu'il fait" },
  { kind: "for", test: /(conseill[ée]e?s? pour|id[ée]al pour|recommand[ée]e?s? pour|pour qui|adapt[ée]e?s? (à|aux)|convient|type de peau|indications?)/i, title: "Conseillé pour" },
  { kind: "composition", test: /(composition|ingr[ée]dient|formule|actifs?|contient|compos[ée])/i, title: "Composition" },
  { kind: "usage", test: /(utilisation|mode d.?emploi|comment l.?utiliser|application|conseils? d.?utilisation|posologie|routine)/i, title: "Utilisation" },
  { kind: "caution", test: /(pr[ée]caution|attention|avertissement|contre.?indication|[àa] [ée]viter|important)/i, title: "Précautions" },
  { kind: "info", test: /(contenance|volume|format|caract[ée]ristique|d[ée]tails?|infos?|livraison|conservation)/i, title: "Infos" },
];

// Emoji, symboles et puces placés en tête de ligne.
const LEAD = /^[\s\p{Extended_Pictographic}\p{Emoji_Presentation}️‍•·\-–—*✓✔→➜▶►◆◇■□●○]+/u;
const BULLET = /^\s*(?:[•·\-–—*✓✔→➜▶►◆●○]|\p{Extended_Pictographic}️?)\s*/u;

const stripLead = (line) => line.replace(LEAD, "").trim();

function kindOf(label) {
  const found = KINDS.find((k) => k.test.test(label));
  return found ? found.kind : null;
}

/** Ligne d'en-tête : « 🧪 Composition : … » ou « Ce qu'il fait : ». */
function headerOf(line) {
  const hadLead = LEAD.test(line);
  const clean = stripLead(line);
  const match = /^([^:]{2,42}?)\s*:\s*(.*)$/.exec(clean);
  if (!match) return null;
  const label = match[1].trim();
  const kind = kindOf(label);
  // Sans emoji ni rubrique connue, « Le matin : … » reste une phrase normale.
  if (!kind && !hadLead) return null;
  if (!kind && label.split(/\s+/).length > 5) return null;
  return { label, kind: kind || "info", rest: match[2].trim() };
}

const tokens = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/(\d+)\s*(ml|g|cl|l)\b/g, "$1$2")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1);

/** Ligne courte qui reprend l'essentiel du nom du produit. */
function sameAsName(line, name) {
  const clean = stripLead(line);
  if (clean.length > 70 || /[.!?]$/.test(clean)) return false;
  const a = tokens(clean);
  const b = tokens(name);
  if (!a.length || !b.length) return false;
  const shared = b.filter((t) => a.includes(t)).length;
  return shared / b.length >= 0.6 && shared / a.length >= 0.5;
}

/**
 * Découpe la description en { intro, sections }. sections = [{ kind, label,
 * lines: [texte], bullets: [texte] }]. structured = false si aucune rubrique.
 */
export function parseDescription(text, productName = "") {
  const raw = String(text || "").replace(/\r/g, "").split("\n").map((l) => l.trim());
  const name = String(productName || "").trim();
  const sections = [];
  const intro = [];
  let current = null;

  raw.forEach((line, index) => {
    if (!line) return;
    // Première ligne qui reprend le nom du produit : déjà affiché en titre.
    if (index === 0 && name && sameAsName(line, name)) return;
    const header = headerOf(line);
    if (header) {
      current = { kind: header.kind, label: header.label, lines: [], bullets: [] };
      sections.push(current);
      if (header.rest) current.lines.push(header.rest);
      return;
    }
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "").trim();
      if (!item) return;
      if (current) current.bullets.push(item);
      else intro.push(item);
      return;
    }
    if (current) current.lines.push(line);
    else intro.push(line);
  });

  return { intro, sections, structured: sections.length > 0 };
}

/** Morceaux courts d'une liste « a, b, c » (composition, profils conseillés). */
export function listItems(text) {
  const parts = String(text || "")
    .replace(/\.$/, "")
    .split(/\s*[,;]\s*|\s+et\s+(?=[^,]+$)/i)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length >= 2 && parts.every((p) => p.length <= 48) ? parts : null;
}

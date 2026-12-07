// Extrait les couleurs réellement présentes dans les images du commerce
// (logo et couverture), pour proposer des palettes qui lui ressemblent.
// Fonctionne dans le navigateur ; en cas d'image inaccessible, renvoie une
// liste vide et le moteur retombe sur les couleurs de l'activité.

const cache = new Map();

function samplePixels(url) {
  if (typeof document === "undefined") return Promise.resolve(null);
  if (cache.has(url)) return cache.get(url);

  const promise = new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 72;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, size, size);
        resolve(ctx.getImageData(0, 0, size, size).data);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });

  cache.set(url, promise);
  return promise;
}

function toHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  return { s, l };
}

const hex = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");

const asHex = (c) => `#${hex(c.r)}${hex(c.g)}${hex(c.b)}`.toUpperCase();

function pick(scored, limit, minDistance) {
  const picked = [];
  for (const color of scored) {
    if (picked.length >= limit) break;
    const tooClose = picked.some(
      (p) => Math.abs(p.r - color.r) + Math.abs(p.g - color.g) + Math.abs(p.b - color.b) < minDistance
    );
    if (!tooClose) picked.push(color);
  }
  return picked;
}

function bucketsOf(pixels, accept) {
  const buckets = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 180) continue;
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const { s, l } = toHsl(r, g, b);
    if (!accept(s, l)) continue;
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const cell = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    cell.r += r;
    cell.g += g;
    cell.b += b;
    cell.n += 1;
    buckets.set(key, cell);
  }
  return [...buckets.values()].map((cell) => {
    const r = cell.r / cell.n;
    const g = cell.g / cell.n;
    const b = cell.b / cell.n;
    const { s, l } = toHsl(r, g, b);
    return { r, g, b, s, l, score: cell.n * (0.4 + s) * (1 - Math.abs(l - 0.5) * 0.6) };
  });
}

export async function colorsFromImages(urls, limit = 6) {
  const scored = [];

  for (const url of (urls || []).filter(Boolean)) {
    const pixels = await samplePixels(url);
    if (!pixels) continue;
    // Fonds blancs, noirs et gris sans identité écartés.
    scored.push(
      ...bucketsOf(pixels, (s, l) => l <= 0.94 && l >= 0.05 && s >= 0.16)
    );
  }

  return pick(scored.sort((a, b) => b.score - a.score), limit, 70).map(asHex);
}

// Tons sombres et neutres : un logo noir reste une identité à respecter.
function darkTones(pixels) {
  return bucketsOf(pixels, (s, l) => s <= 0.22 && l <= 0.3 && l >= 0.03)
    .sort((a, b) => b.score - a.score)
    .slice(0, 1);
}

/**
 * Couleurs de marque : dominantes chromatiques du logo puis de la couverture,
 * complétées par un ton sombre si l'identité est surtout neutre.
 */
export async function brandColors(logo, cover, limit = 6) {
  const urls = [logo, cover].filter(Boolean);
  if (!urls.length) return [];

  const chromatic = await colorsFromImages(urls, limit);
  if (chromatic.length >= 3) return chromatic;

  const extra = [];
  for (const url of urls) {
    const pixels = await samplePixels(url);
    if (!pixels) continue;
    extra.push(...darkTones(pixels).map(asHex));
  }

  return [...new Set([...chromatic, ...extra])].slice(0, limit);
}

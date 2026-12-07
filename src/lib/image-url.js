// Les anciennes photos (hébergées par Base44) sont servies par son service d'images,
// redimensionnées et compressées. Les photos Cloudinary reçoivent format et
// qualité automatiques (WebP/AVIF selon le navigateur) et une largeur maximale.
const PUBLIC_FILE = /^https?:\/\/base44\.app\/api\/apps\/([^/]+)\/files\/mp\/public\/\1\/(.+)$/i;
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/)(.+)$/i;
// Un segment de transformation Cloudinary contient « x_… » séparés par des virgules.
const TRANSFORM_SEGMENT = /^(?:[a-z]{1,3}_[^/,]+)(?:,[a-z]{1,3}_[^/,]+)*$/i;

export function isCloudinary(url) {
  return CLOUDINARY.test(String(url || ""));
}

/** URL Cloudinary redimensionnée (largeur max) en format et qualité automatiques. */
export function cloudinaryUrl(url, { width, crop = "c_limit" } = {}) {
  const raw = cloudinaryOriginal(String(url || "").trim());
  const match = CLOUDINARY.exec(raw);
  if (!match) return raw;
  const [, base, rest] = match;
  const first = rest.split("/")[0];
  // Ne touche pas une URL déjà transformée.
  if (TRANSFORM_SEGMENT.test(first) && !/^v\d+$/.test(first)) return raw;
  if (/\/video\/upload\//.test(base)) return `${base}q_auto/${rest}`;
  const parts = ["f_auto", "q_auto"];
  if (width) parts.push(crop, `w_${Math.round(width)}`);
  return `${base}${parts.join(",")}/${rest}`;
}

/** Retire la transformation automatique ajoutée par cloudinaryUrl (pour recalculer les tailles). */
export function cloudinaryOriginal(url) {
  return String(url || "").replace(/(\/(?:image|video)\/upload\/)f_auto,q_auto(?:,c_[a-z]+,w_\d+)?\//i, "$1");
}

export const CLOUDINARY_WIDTHS = [320, 480, 640, 828, 1080, 1440];

export function cloudinarySrcSet(url) {
  url = cloudinaryOriginal(url);
  return CLOUDINARY_WIDTHS.map((w) => `${cloudinaryUrl(url, { width: w })} ${w}w`).join(", ");
}

export function optimizedImage(url, { width = 1600 } = {}) {
  const raw = String(url || "").trim();
  if (!raw) return raw;
  if (isCloudinary(raw)) return cloudinaryUrl(raw, { width });
  const match = PUBLIC_FILE.exec(raw);
  if (!match) return raw;
  return `https://media.base44.com/images/public/${match[1]}/${match[2]}`;
}

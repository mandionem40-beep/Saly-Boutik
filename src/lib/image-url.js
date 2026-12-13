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
export function cloudinaryUrl(url, { width, crop = "c_limit", eco = false } = {}) {
  const raw = cloudinaryOriginal(String(url || "").trim());
  const match = CLOUDINARY.exec(raw);
  if (!match) return raw;
  const [, base, rest] = match;
  const first = rest.split("/")[0];
  // Ne touche pas une URL déjà transformée.
  if (TRANSFORM_SEGMENT.test(first) && !/^v\d+$/.test(first)) return raw;
  if (/\/video\/upload\//.test(base)) return `${base}q_auto/${rest}`;
  const parts = ["f_auto", eco ? "q_auto:eco" : "q_auto"];
  if (width) parts.push(crop, `w_${Math.round(width)}`);
  return `${base}${parts.join(",")}/${rest}`;
}

/** Retire la transformation automatique ajoutée par cloudinaryUrl (pour recalculer les tailles). */
export function cloudinaryOriginal(url) {
  return String(url || "").replace(/(\/(?:image|video)\/upload\/)f_auto,q_auto(?:,c_[a-z]+,w_\d+)?\//i, "$1");
}

export const CLOUDINARY_WIDTHS = [320, 480, 640, 828, 1080, 1440];

export function cloudinarySrcSet(url, { eco = false } = {}) {
  url = cloudinaryOriginal(url);
  // Connexion lente : tailles plafonnées et compression plus forte.
  const widths = eco ? CLOUDINARY_WIDTHS.filter((w) => w <= 640) : CLOUDINARY_WIDTHS;
  return widths.map((w) => `${cloudinaryUrl(url, { width: w, eco })} ${w}w`).join(", ");
}

/**
 * Image d'aperçu de lien (WhatsApp, Facebook…) : JPEG classique, taille
 * raisonnable et adresse directe, pour que l'aperçu s'affiche à coup sûr.
 */
export function ogImageUrl(url, { width = 1000 } = {}) {
  const raw = cloudinaryOriginal(String(url || "").trim());
  if (!raw) return "";
  const match = CLOUDINARY.exec(raw);
  if (!match || /\/video\/upload\//.test(match[1])) return optimizedImage(raw);
  const [, base, rest] = match;
  const first = rest.split("/")[0];
  if (TRANSFORM_SEGMENT.test(first) && !/^v\d+$/.test(first)) return raw;
  // Extension .jpg : certains robots d'aperçu se fient à l'extension du fichier.
  const jpgRest = rest.replace(/\.(webp|avif|heic|heif|png|gif)$/i, ".jpg");
  return `${base}f_jpg,q_auto:good,c_limit,w_${Math.round(width)}/${jpgRest}`;
}

export function optimizedImage(url, { width = 1600 } = {}) {
  const raw = String(url || "").trim();
  if (!raw) return raw;
  if (isCloudinary(raw)) return cloudinaryUrl(raw, { width });
  const match = PUBLIC_FILE.exec(raw);
  if (!match) return raw;
  return `https://media.base44.com/images/public/${match[1]}/${match[2]}`;
}

/** Connexion lente ou « économie de données » activée sur le téléphone. */
export function lowDataMode() {
  if (typeof navigator === "undefined") return false;
  const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!c) return false;
  return Boolean(c.saveData) || ["slow-2g", "2g"].includes(c.effectiveType);
}

/**
 * Icône d'application carrée (PNG) tirée d'un logo Cloudinary : le logo est
 * centré sur fond uni à la taille exacte demandée. « maskable » garde une
 * marge de sécurité pour les icônes découpées en rond par Android.
 * Renvoie "" si le logo n'est pas sur Cloudinary.
 */
export function cloudinaryIcon(url, size, { maskable = false, background = "white" } = {}) {
  const raw = cloudinaryOriginal(String(url || "").trim());
  const match = CLOUDINARY.exec(raw);
  if (!match || /\/video\/upload\//.test(match[1])) return "";
  const [, base, rest] = match;
  const first = rest.split("/")[0];
  if (TRANSFORM_SEGMENT.test(first) && !/^v\d+$/.test(first)) return "";
  const bg = `b_${String(background).replace("#", "rgb:")}`;
  const inner = maskable ? Math.round(size * 0.72) : Math.round(size * 0.9);
  return `${base}c_pad,${bg},w_${inner},h_${inner}/c_pad,${bg},w_${size},h_${size},f_png/${rest}`;
}

/**
 * Vidéo Cloudinary lisible partout et légère : MP4 (H.264), qualité auto,
 * 1080 px max. Renvoie "" si ce n'est pas une vidéo Cloudinary sans réglages.
 */
export function cloudinaryVideo(url) {
  const raw = String(url || "").trim();
  const m = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.+)$/i.exec(raw);
  if (!m) return "";
  const [, base, rest] = m;
  const first = rest.split("/")[0];
  if (!/^v\d+$/.test(first) && /[a-z]_/.test(first)) return "";
  return `${base}f_mp4,vc_h264,q_auto,c_limit,w_1080/${rest.replace(/\.[a-z0-9]+$/i, "")}.mp4`;
}

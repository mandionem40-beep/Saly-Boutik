// Préparation des images côté navigateur, conçue pour que TOUT passe :
// - n'importe quel poids (photos de 50 Mo, scans, captures géantes…) ;
// - n'importe quel format : JPEG, PNG, WebP, AVIF, GIF, BMP, ICO, SVG,
//   HEIC/HEIF (iPhone, même sur Android et Windows), TIFF, et fichiers sans
//   extension ou sans type (WhatsApp, explorateurs de fichiers…).
// L'image est décodée, orientée (EXIF), réduite proprement par paliers puis
// réencodée en fichier léger (JPEG, ou WebP/PNG si elle a de la transparence).
// Les GIF animés et les SVG restent intacts. Si un format reste illisible par
// le navigateur, l'original est envoyé : Cloudinary le convertit lui-même.

const MAX_INPUT_BYTES = 200 * 1024 * 1024; // garde-fou mémoire du téléphone
const RAW_MAX_BYTES = 9.5 * 1024 * 1024; // limite d'un envoi brut chez Cloudinary
const TARGET_BYTES = 8 * 1024 * 1024; // fichier préparé : toujours sous cette taille
const IMAGE_EXT = /\.(jpe?g|jfif|jpe|pjpeg|pjp|png|apng|webp|heic|heif|hif|avif|gif|bmp|dib|tiff?|svgz?|ico|cur|jxl|jp2)$/i;
const OTHER_MEDIA_EXT = /\.(mp4|mov|m4v|webm|3gp|mkv|avi|mp3|wav|pdf|docx?|xlsx?|zip|txt)$/i;

export function isImageFile(file) {
  const type = String(file?.type || "").toLowerCase();
  if (type.startsWith("image/")) return true;
  if (IMAGE_EXT.test(file?.name || "")) return true;
  // Type et extension inconnus (fréquent sur Android) : on laisse le décodage trancher.
  return !type && !OTHER_MEDIA_EXT.test(file?.name || "");
}

/** Reconnaît le vrai format d'après les premiers octets du fichier. */
export async function sniffImage(file) {
  try {
    const b = new Uint8Array(await file.slice(0, 64).arrayBuffer());
    const s = (i, n) => String.fromCharCode(...b.slice(i, i + n));
    if (b[0] === 0xff && b[1] === 0xd8) return "jpeg";
    if (b[0] === 0x89 && s(1, 3) === "PNG") return "png";
    if (s(0, 3) === "GIF") return "gif";
    if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return "webp";
    if (s(0, 2) === "BM") return "bmp";
    if ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a) || (b[0] === 0x4d && b[1] === 0x4d && b[3] === 0x2a)) return "tiff";
    if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return "ico";
    if (s(4, 4) === "ftyp") {
      const brand = s(8, 4).toLowerCase();
      if (/avif|avis/.test(brand)) return "avif";
      if (/heic|heix|hevc|hevx|heim|heis|mif1|msf1/.test(brand)) return "heic";
    }
    const head = s(0, 64).toLowerCase();
    if (head.includes("<svg") || head.includes("<?xml")) return "svg";
  } catch {
    /* lecture impossible : on continue sans indice */
  }
  return "";
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Photo illisible"));
    reader.readAsDataURL(file);
  });
}

export function dataUrlToFile(dataUrl, name) {
  const [head, body] = String(dataUrl).split(",");
  const type = (/data:([^;]+)/.exec(head) || [])[1] || "application/octet-stream";
  const bytes = Uint8Array.from(atob(body || ""), (c) => c.charCodeAt(0));
  return new File([bytes], name, { type });
}

const MIME = { jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", bmp: "image/bmp", tiff: "image/tiff", ico: "image/x-icon", avif: "image/avif", heic: "image/heic", svg: "image/svg+xml" };

/** Résultat « original intact » (GIF animé, SVG, format inconnu du navigateur). */
async function rawResult(file, base, kind) {
  if (file.size > RAW_MAX_BYTES) {
    throw Object.assign(new Error("Ce format d'image ne peut pas être allégé sur cet appareil et dépasse 10 Mo. Enregistrez-la en JPEG ou faites une capture d'écran, puis réessayez."), { status: 413 });
  }
  const type = file.type || MIME[kind] || "application/octet-stream";
  const ext = (/\.([a-z0-9]+)$/i.exec(file.name || "") || [])[1] || (kind === "jpeg" ? "jpg" : kind) || "jpg";
  const named = file.name && /\.[a-z0-9]+$/i.test(file.name) && file.type ? file : new File([file], `${base}.${ext}`, { type });
  const dataUrl = await readAsDataUrl(named);
  return { dataUrl, file: named, raw: true, name: named.name, type, width: 0, height: 0 };
}

export async function compressImage(file, { max = 1600, quality = 0.82 } = {}) {
  if (!file) throw new Error("Aucune image sélectionnée.");
  if (!isImageFile(file)) throw new Error("Choisissez une image (JPG, PNG, WebP, HEIC, SVG…).");
  if (file.size > MAX_INPUT_BYTES) throw new Error("Image trop lourde (200 Mo maximum).");
  const base = (file.name || "image").replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-").slice(0, 60) || "image";
  const kind = await sniffImage(file);
  const extKind = (/\.([a-z0-9]+)$/i.exec(file.name || "") || [])[1]?.toLowerCase() || "";

  // GIF (souvent animé) et SVG (vectoriel) : on garde l'original s'il reste raisonnable.
  if ((kind === "gif" || kind === "svg" || /svg/.test(extKind)) && file.size <= RAW_MAX_BYTES) {
    return rawResult(file, base, kind || "svg");
  }
  let source = await decode(file).catch(() => null);
  if (!source && (kind === "heic" || /^(heic|heif|hif)$/.test(extKind) || /heic|heif/i.test(file.type || ""))) {
    source = await decodeHeic(file).catch(() => null);
  }
  if (!source && (kind === "tiff" || /^tiff?$/.test(extKind))) {
    source = await decodeTiff(file).catch(() => null);
  }
  if (!source) {
    if (!kind && !String(file.type || "").startsWith("image/") && !IMAGE_EXT.test(file.name || "")) {
      throw new Error("Ce fichier n'est pas une image lisible. Choisissez une photo (JPG, PNG, HEIC…).");
    }
    return rawResult(file, base, kind);
  }

  const w0 = source.width || source.naturalWidth || 1;
  const h0 = source.height || source.naturalHeight || 1;
  const alpha = kind === "png" || kind === "webp" || kind === "ico" || kind === "avif" || /png|webp|ico|avif/i.test(file.type || extKind);

  let canvas = drawScaled(source, w0, h0, max, alpha);
  if (source.close) source.close();

  // Encodage, en réduisant qualité puis dimensions jusqu'à passer sous la cible.
  let q = quality;
  let blob = null;
  for (let attempt = 0; attempt < 7; attempt += 1) {
    blob = await encode(canvas, alpha, q);
    if (blob && blob.size <= TARGET_BYTES) break;
    if (q > 0.6) q -= 0.1;
    else canvas = drawScaled(canvas, canvas.width, canvas.height, Math.round(Math.max(canvas.width, canvas.height) * 0.75), alpha);
  }
  if (!blob) return rawResult(file, base, kind);
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const name = `${base}.${ext}`;
  const out = new File([blob], name, { type: blob.type });
  const dataUrl = await readAsDataUrl(out);
  return { dataUrl, file: out, raw: false, name, type: blob.type, width: canvas.width, height: canvas.height };
}

/** Réduction par paliers successifs (÷2) : image nette, sans crénelage ni saturation mémoire. */
function drawScaled(source, w0, h0, max, alpha) {
  const scale = Math.min(1, max / Math.max(w0, h0));
  const tw = Math.max(1, Math.round(w0 * scale));
  const th = Math.max(1, Math.round(h0 * scale));
  let cur = source;
  let cw = w0;
  let ch = h0;
  while (cw / 2 >= tw * 1.01 && ch / 2 >= th * 1.01) {
    const nw = Math.round(cw / 2);
    const nh = Math.round(ch / 2);
    const step = makeCanvas(nw, nh);
    const sctx = step.getContext("2d");
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(cur, 0, 0, nw, nh);
    cur = step;
    cw = nw;
    ch = nh;
  }
  const canvas = makeCanvas(tw, th);
  const ctx = canvas.getContext("2d");
  if (!alpha) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, tw, th);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(cur, 0, 0, tw, th);
  return canvas;
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function toBlob(canvas, type, q) {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), type, q);
    } catch {
      resolve(null);
    }
  });
}

async function encode(canvas, alpha, q) {
  if (alpha) {
    const webp = await toBlob(canvas, "image/webp", q);
    if (webp && webp.type === "image/webp") return webp;
    return toBlob(canvas, "image/png");
  }
  return toBlob(canvas, "image/jpeg", q);
}

/** Décodage tolérant : bitmap natif (EXIF appliqué), puis <img>. */
async function decode(file) {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      /* format non décodable en bitmap : on tente via <img> */
    }
    try {
      return await createImageBitmap(file);
    } catch {
      /* on tente via <img> */
    }
  }
  return decodeWithImage(file);
}

function decodeWithImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (!img.naturalWidth || !img.naturalHeight) {
        reject(new Error("Photo vide"));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Photo illisible"));
    };
    img.src = url;
  });
}

/** Photos iPhone (HEIC/HEIF) sur les navigateurs qui ne les lisent pas. */
async function decodeHeic(file) {
  const { default: heic2any } = await import("heic2any");
  const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
  const blob = Array.isArray(out) ? out[0] : out;
  return decode(new File([blob], "photo.jpg", { type: "image/jpeg" }));
}

/** Images TIFF (scans, appareils photo). */
async function decodeTiff(file) {
  const mod = await import("utif");
  const UTIF = mod.default || mod;
  const buf = await file.arrayBuffer();
  const ifds = UTIF.decode(buf);
  if (!ifds?.length) throw new Error("TIFF vide");
  UTIF.decodeImage(buf, ifds[0]);
  const rgba = UTIF.toRGBA8(ifds[0]);
  const w = ifds[0].width;
  const h = ifds[0].height;
  const canvas = makeCanvas(w, h);
  canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer), w, h), 0, 0);
  return canvas;
}

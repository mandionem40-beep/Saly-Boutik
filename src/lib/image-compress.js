// Préparation côté navigateur : orientation EXIF corrigée, redimensionnement
// sans étirement. Les photos deviennent des JPEG légers ; les images avec
// transparence (PNG, WebP, GIF, SVG, logos…) gardent leur fond transparent (WebP).
// Si le navigateur ne sait pas lire le format (HEIC sur Android, TIFF…), le
// fichier d'origine est envoyé tel quel : Cloudinary le convertit à l'affichage.
const MAX_INPUT_BYTES = 80 * 1024 * 1024;
const IMAGE_EXT = /\.(jpe?g|jfif|jpe|png|webp|heic|heif|avif|gif|bmp|tiff?|svg|ico)$/i;
const ALPHA = /(png|webp|gif|svg|avif|icon)/i;

export function isImageFile(file) {
  const type = String(file?.type || "").toLowerCase();
  return type.startsWith("image/") || IMAGE_EXT.test(file?.name || "");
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

export async function compressImage(file, { max = 1600, quality = 0.82 } = {}) {
  if (!file) throw new Error("Aucune image sélectionnée.");
  if (!isImageFile(file)) throw new Error("Choisissez une image (JPG, PNG, WebP, HEIC, SVG…).");
  if (file.size > MAX_INPUT_BYTES) throw new Error("Image trop lourde (80 Mo maximum).");
  const base = (file.name || "image").replace(/\.[^.]+$/, "").slice(0, 60) || "image";

  let source;
  try {
    source = await decode(file);
  } catch {
    // Format que le navigateur ne sait pas lire : envoi de l'original.
    const dataUrl = await readAsDataUrl(file);
    return { dataUrl, file, raw: true, name: file.name || base, type: file.type || "", width: 0, height: 0 };
  }
  const w0 = source.width || source.naturalWidth || 1;
  const h0 = source.height || source.naturalHeight || 1;
  const scale = Math.min(1, max / Math.max(w0, h0));
  const width = Math.max(1, Math.round(w0 * scale));
  const height = Math.max(1, Math.round(h0 * scale));
  const alpha = ALPHA.test(file.type || "") || /\.(png|webp|gif|svg|ico)$/i.test(file.name || "");

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!alpha) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(source, 0, 0, width, height);
  if (source.close) source.close();

  let dataUrl = alpha ? canvas.toDataURL("image/webp", quality) : canvas.toDataURL("image/jpeg", quality);
  // Certains navigateurs n'encodent pas le WebP : PNG à la place.
  if (alpha && !dataUrl.startsWith("data:image/webp")) dataUrl = canvas.toDataURL("image/png");
  const ext = dataUrl.startsWith("data:image/webp") ? "webp" : dataUrl.startsWith("data:image/png") ? "png" : "jpg";
  const name = `${base}.${ext}`;
  return { dataUrl, file: dataUrlToFile(dataUrl, name), raw: false, name, type: `image/${ext === "jpg" ? "jpeg" : ext}`, width, height };
}

/** Décodage tolérant : bitmap natif (EXIF appliqué), puis <img>, puis nouveau essai. */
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

// Préparation côté navigateur : orientation EXIF corrigée, redimensionnement
// sans étirement, réencodage JPEG universel (JPG, PNG, WebP, HEIC/HEIF, AVIF,
// GIF, BMP…). Le fichier envoyé est toujours lisible par tous les navigateurs.
const MAX_INPUT_BYTES = 12 * 1024 * 1024;
const IMAGE_EXT = /\.(jpe?g|png|webp|heic|heif|avif|gif|bmp|tiff?)$/i;

export async function compressImage(file, { max = 1600, quality = 0.86 } = {}) {
  if (!file) throw new Error("Aucune photo sélectionnée.");
  const type = String(file.type || "").toLowerCase();
  if (!type.startsWith("image/") && !IMAGE_EXT.test(file.name || "")) {
    throw new Error("Choisissez une photo (JPG, PNG, WebP, HEIC…).");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("Photo trop lourde (12 Mo maximum).");
  }

  const source = await decode(file);
  const scale = Math.min(1, max / Math.max(source.width || 1, source.height || 1));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  if (source.close) source.close();

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return { dataUrl, width, height, name: (file.name || "photo").replace(/\.[^.]+$/, "").slice(0, 60) + ".jpg" };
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
  try {
    return await decodeWithImage(file);
  } catch {
    throw new Error("Cette photo n'a pas pu être lue. Sur iPhone : Réglages › Appareil photo › Formats › « Le plus compatible », puis réessayez.");
  }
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

// Envoi robuste vers Cloudinary avec un ticket signé par le serveur :
// - gros fichiers (vidéos, images lourdes) découpés en morceaux de 6 Mo,
//   ce qui passe même sur une connexion mobile lente ;
// - nouvel essai automatique en cas de coupure réseau ;
// - adresse finale toujours lisible par les navigateurs (HEIC/TIFF → JPG,
//   MOV/3GP/MKV… → MP4, convertis par Cloudinary).

const CHUNK = 6 * 1024 * 1024;
const SINGLE_MAX = 12 * 1024 * 1024;
const WEB_IMAGE = /^(jpe?g|png|webp|gif|svg|avif)$/i;
const WEB_VIDEO = /^(mp4|webm)$/i;

function buildForm(ticket, part, name) {
  const form = new FormData();
  Object.entries(ticket.fields || {}).forEach(([key, value]) => form.append(key, String(value)));
  form.append("file", part, name || "upload");
  return form;
}

function cloudError(body, status) {
  const raw = String(body?.error?.message || "");
  let message = "Envoi impossible. Vérifiez votre connexion et réessayez.";
  if (/file size too large|too large/i.test(raw)) {
    message = "Fichier trop lourd pour l'hébergement (images : 10 Mo, vidéos : 100 Mo après préparation).";
  } else if (/format|invalid image|unsupported/i.test(raw)) {
    message = "Ce format de fichier n'est pas pris en charge. Essayez en JPG, PNG ou MP4.";
  } else if (raw) {
    message = `Envoi refusé : ${raw}`;
  }
  return Object.assign(new Error(message), { status: status || 400, cloud: raw });
}

async function post(url, form, headers = {}, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, { method: "POST", body: form, headers });
      const body = await res.json().catch(() => ({}));
      if (res.ok) return body;
      // Erreur définitive (format, taille…) : inutile de réessayer.
      if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) throw cloudError(body, res.status);
      lastError = cloudError(body, res.status);
    } catch (error) {
      if (error?.cloud !== undefined) throw error;
      lastError = error;
    }
    await new Promise((r) => setTimeout(r, 800 * (i + 1) * (i + 1)));
  }
  throw lastError || new Error("Envoi impossible.");
}

/** Adresse finale lisible partout (conversion à la volée par Cloudinary). */
export function deliverableUrl(body) {
  const url = String(body?.secure_url || "");
  if (!url) return "";
  const format = String(body.format || "").toLowerCase();
  if (body.resource_type === "image" && format && !WEB_IMAGE.test(format)) return url.replace(/\.[a-z0-9]+$/i, ".jpg");
  if (body.resource_type === "video" && format && !WEB_VIDEO.test(format)) return url.replace(/\.[a-z0-9]+$/i, ".mp4");
  return url;
}

/** Envoie un fichier (image ou vidéo) chez Cloudinary et renvoie son adresse publique. */
export async function sendToCloudinary(ticket, file, { onProgress } = {}) {
  const size = file?.size || 0;
  const name = file?.name || "upload";
  if (size <= SINGLE_MAX) {
    const body = await post(ticket.url, buildForm(ticket, file, name));
    onProgress?.(1);
    return deliverableUrl(body);
  }
  const id = `sb${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  let body = null;
  for (let start = 0; start < size; start += CHUNK) {
    const end = Math.min(size, start + CHUNK);
    body = await post(ticket.url, buildForm(ticket, file.slice(start, end, file.type), name), {
      "X-Unique-Upload-Id": id,
      "Content-Range": `bytes ${start}-${end - 1}/${size}`,
    });
    onProgress?.(end / size);
  }
  const url = deliverableUrl(body);
  if (!url) throw new Error("Envoi incomplet. Réessayez.");
  return url;
}

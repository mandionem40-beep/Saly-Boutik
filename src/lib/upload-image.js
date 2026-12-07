import { compressImage } from "@/lib/image-compress";

// Envoi direct chez Cloudinary avec un ticket signé par le serveur.
export async function sendWithTicket(ticket, file) {
  const form = new FormData();
  Object.entries(ticket.fields || {}).forEach(([key, value]) => form.append(key, String(value)));
  form.append("file", file);
  const res = await fetch(ticket.url, { method: "POST", body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body?.secure_url) {
    throw Object.assign(new Error(body?.error?.message ? `Image refusée : ${body.error.message}` : "Envoi de l'image impossible."), {
      status: res.status,
    });
  }
  return body.secure_url;
}

// Le serveur n'accepte pas les envois trop lourds (limite des fonctions) :
// au-delà, l'image doit partir directement chez Cloudinary.
const SERVER_MAX_CHARS = 5_500_000;

/**
 * Image d'un commerçant (produit, logo, couverture…), de n'importe quel format
 * et de n'importe quelle taille : préparée dans le navigateur, puis envoyée
 * directement chez Cloudinary, sinon par le serveur.
 */
export async function uploadMerchantImage(file, { businessId, token, max = 1600, quality = 0.82, getTicket, serverUpload }) {
  const prepared = await compressImage(file, { max, quality });
  let ticket = null;
  if (getTicket) ticket = await getTicket({ data: { businessId, token } }).catch(() => null);
  if (ticket?.provider === "cloudinary") {
    try {
      return await sendWithTicket(ticket, prepared.file);
    } catch (err) {
      if (prepared.dataUrl.length > SERVER_MAX_CHARS) throw err;
    }
  }
  if (prepared.dataUrl.length > SERVER_MAX_CHARS) {
    throw new Error("Image trop lourde pour être envoyée. Réessaie dans un instant.");
  }
  const { url } = await serverUpload({ data: { businessId, token, filename: prepared.name, dataUrl: prepared.dataUrl } });
  return url;
}

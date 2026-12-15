import { createHmac, timingSafeEqual } from "node:crypto";

// Client WhatsApp (API Cloud de Meta ou 360dialog, même format de messages).

function endpoint(config, path) {
  if (config.provider === "360dialog") return `${config.apiBase}${path}`;
  return `${config.apiBase}/${config.phoneNumberId}${path}`;
}

function authHeaders(config) {
  return config.provider === "360dialog"
    ? { "D360-API-KEY": config.token }
    : { Authorization: `Bearer ${config.token}` };
}

export class WhatsAppError extends Error {
  constructor(message, code, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

// API Meta directe : l'identifiant du numéro est retrouvé depuis le compte WhatsApp
// Business (une fois par instance) quand WA_PHONE_NUMBER_ID n'est pas renseigné.
let cachedPhoneId = "";
export async function listPhoneNumbers(config) {
  const url = `${config.apiBase}/${config.wabaId}/phone_numbers?fields=id,display_phone_number,verified_name,status,platform_type,code_verification_status`;
  const response = await fetch(url, { headers: authHeaders(config) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new WhatsAppError(String(data?.error?.message || `Meta ${response.status}`).slice(0, 300), Number(data?.error?.code) || 0, response.status);
  return data?.data || [];
}

export async function ensurePhoneId(config) {
  if (config.provider !== "meta" || config.phoneNumberId) return;
  if (!cachedPhoneId) {
    const numbers = await listPhoneNumbers(config);
    const digitsOf = (v) => String(v || "").replace(/\D/g, "");
    const match = numbers.find((n) => digitsOf(n.display_phone_number) === config.displayPhone) || numbers[0];
    if (!match) throw new WhatsAppError("Aucun numéro trouvé dans le compte WhatsApp Business.", 0, 404);
    cachedPhoneId = String(match.id);
  }
  config.phoneNumberId = cachedPhoneId;
}

// Abonne l'app Meta au compte WhatsApp Business : sans ça, aucun message n'arrive.
export async function subscribeApp(config) {
  const response = await fetch(`${config.apiBase}/${config.wabaId}/subscribed_apps`, { method: "POST", headers: authHeaders(config) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new WhatsAppError(String(data?.error?.message || `Meta ${response.status}`).slice(0, 300), Number(data?.error?.code) || 0, response.status);
  return data;
}

// ---------- Evolution API (QR code, sans Meta) ----------
const isEvo = (config) => config.provider === "evolution";
const evoMedia = new Map(); // id local → { base64, mime } (médias à envoyer)

async function evo(config, path, body) {
  const response = await fetch(`${config.apiBase}${path}/${encodeURIComponent(config.evoInstance)}`, {
    method: "POST",
    headers: { apikey: config.token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = data?.response?.message || data?.message || data?.error || `Evolution ${response.status}`;
    throw new WhatsAppError(String(Array.isArray(msg) ? msg.join(" ") : msg).slice(0, 300), 0, response.status);
  }
  return data?.key?.id || data?.id || null;
}

async function post(config, path, body) {
  await ensurePhoneId(config);
  const response = await fetch(endpoint(config, path), {
    method: "POST",
    headers: { ...authHeaders(config), "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.error) {
    const err = data?.error || {};
    throw new WhatsAppError(String(err.message || `WhatsApp ${response.status}`).slice(0, 300), Number(err.code) || 0, response.status);
  }
  return data;
}

const outId = (data) => data?.messages?.[0]?.id || null;

export async function sendText(config, to, text) {
  const body = String(text || "").slice(0, 4000);
  if (!body.trim()) return null;
  if (isEvo(config)) return evo(config, "/message/sendText", { number: to, text: body });
  return outId(await post(config, "/messages", { recipient_type: "individual", to, type: "text", text: { body, preview_url: true } }));
}

export async function sendImage(config, to, link, caption) {
  if (isEvo(config)) return evo(config, "/message/sendMedia", { number: to, mediatype: "image", media: link, caption: String(caption || "").slice(0, 1000) });
  return outId(await post(config, "/messages", { to, type: "image", image: { link, caption: String(caption || "").slice(0, 1000) } }));
}

export async function sendImageById(config, to, mediaId, caption) {
  if (isEvo(config)) {
    const m = evoMedia.get(mediaId);
    if (!m) throw new WhatsAppError("Média introuvable", 0, 404);
    return evo(config, "/message/sendMedia", { number: to, mediatype: "image", mimetype: m.mime, media: m.base64, caption: String(caption || "").slice(0, 1000) });
  }
  return outId(await post(config, "/messages", { to, type: "image", image: { id: mediaId, caption: String(caption || "").slice(0, 1000) } }));
}

export async function sendAudio(config, to, mediaId, voice = true) {
  if (isEvo(config)) {
    const m = evoMedia.get(mediaId);
    if (!m) throw new WhatsAppError("Média introuvable", 0, 404);
    return evo(config, "/message/sendWhatsAppAudio", { number: to, audio: m.base64 });
  }
  // voice: true → affiché comme une note vocale (fichier OGG/Opus).
  const audio = voice ? { id: mediaId, voice: true } : { id: mediaId };
  return outId(await post(config, "/messages", { to, type: "audio", audio }));
}

export async function sendTemplate(config, to, name, params = []) {
  if (isEvo(config)) return sendText(config, to, params.join("\n"));
  return outId(
    await post(config, "/messages", {
      to,
      type: "template",
      template: {
        name,
        language: { code: config.templateLang },
        components: params.length
          ? [{ type: "body", parameters: params.map((text) => ({ type: "text", text: String(text).slice(0, 1000) })) }]
          : [],
      },
    })
  );
}

// Accusé de lecture + « en train d'écrire… » pendant que l'agent prépare la réponse.
export async function markReadTyping(config, messageId, to) {
  if (!messageId) return;
  if (isEvo(config)) {
    if (to) await evo(config, "/chat/sendPresence", { number: to, presence: "composing", delay: 3000 }).catch(() => null);
    return;
  }
  const body = { status: "read", message_id: messageId };
  if (config.provider === "meta") body.typing_indicator = { type: "text" };
  await post(config, "/messages", body).catch(() => null);
}

// Téléchargement d'un média reçu (note vocale, image).
export async function downloadMedia(config, mediaId) {
  // Evolution : le média arrive déjà dans le webhook (base64), rangé sous un id local.
  if (isEvo(config)) {
    const m = evoMedia.get(mediaId);
    if (!m) throw new WhatsAppError("Média non reçu dans le webhook (activer base64)", 0, 404);
    return { buffer: Buffer.from(m.base64, "base64"), mime: m.mime };
  }
  const metaUrl = config.provider === "360dialog" ? `${config.apiBase}/${mediaId}` : `${config.apiBase}/${mediaId}`;
  const info = await fetch(metaUrl, { headers: authHeaders(config) }).then((r) => r.json());
  let url = String(info?.url || "");
  if (!url) throw new WhatsAppError("Média introuvable", 0, 404);
  if (config.provider === "360dialog") url = url.replace("https://lookaside.fbsbx.com", config.apiBase);
  const response = await fetch(url, { headers: authHeaders(config) });
  if (!response.ok) throw new WhatsAppError(`Téléchargement du média refusé (${response.status})`, 0, response.status);
  return { buffer: Buffer.from(await response.arrayBuffer()), mime: String(info?.mime_type || response.headers.get("content-type") || "") };
}

export async function uploadMedia(config, buffer, mime, filename) {
  if (isEvo(config)) {
    const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    evoMedia.set(id, { base64: Buffer.from(buffer).toString("base64"), mime });
    return id;
  }
  await ensurePhoneId(config);
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", mime);
  form.append("file", new Blob([buffer], { type: mime }), filename);
  const url = config.provider === "360dialog" ? `${config.apiBase}/media` : endpoint(config, "/media");
  const response = await fetch(url, { method: "POST", headers: authHeaders(config), body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.id) throw new WhatsAppError(String(data?.error?.message || "Envoi du média refusé").slice(0, 300), 0, response.status);
  return data.id;
}

// Signature Meta : X-Hub-Signature-256 = "sha256=" + HMAC(app secret, corps brut).
export function verifyMetaSignature(rawBody, header, appSecret) {
  const received = String(header || "").replace(/^sha256=/, "").trim().toLowerCase();
  if (!received || !appSecret) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Hors de la fenêtre de 24 h, WhatsApp refuse un message libre (code 131047).
export const isOutsideWindow = (error) => error instanceof WhatsAppError && [131047, 131026].includes(error.code);

// Webhook Evolution API (événement messages.upsert, médias en base64).
const jidNumber = (jid) => String(jid || "").split("@")[0].split(":")[0];

export function parseEvolutionWebhook(payload) {
  const event = String(payload?.event || "").toLowerCase().replace(/_/g, ".");
  if (event !== "messages.upsert") return [];
  const items = Array.isArray(payload?.data) ? payload.data : [payload?.data].filter(Boolean);
  const events = [];
  for (const d of items) {
    const key = d?.key || {};
    const jid = key.remoteJid?.includes("@lid") && key.remoteJidAlt ? key.remoteJidAlt : key.remoteJid;
    if (!jid || jid.endsWith("@g.us") || jid.includes("status@broadcast") || jid.endsWith("@newsletter")) continue;
    const waId = jidNumber(jid);
    const m = d.message || {};
    const type = d.messageType || Object.keys(m).find((k) => k.endsWith("Message") || k === "conversation") || "";
    const kind = /audio/i.test(type) ? "audio" : /image/i.test(type) ? "image" : /video/i.test(type) ? "video" : /document/i.test(type) ? "document" : "text";
    const text = m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || m.buttonsResponseMessage?.selectedDisplayText || m.listResponseMessage?.title || "";
    let mediaId = "";
    if (m.base64 && kind !== "text") {
      mediaId = `in-${key.id}`;
      const mime = String(m.audioMessage?.mimetype || m.imageMessage?.mimetype || m.videoMessage?.mimetype || m.documentMessage?.mimetype || "").split(";")[0];
      evoMedia.set(mediaId, { base64: m.base64, mime: mime || (kind === "audio" ? "audio/ogg" : "image/jpeg") });
    }
    if (key.fromMe) {
      // Message envoyé depuis le téléphone (pas par l'agent) → Mandione reprend la main.
      if (["android", "ios", "desktop"].includes(String(d.source || ""))) {
        events.push({ type: "echo", waId, messageId: String(key.id || ""), kind, text });
      }
      continue;
    }
    const ref = m.extendedTextMessage?.contextInfo?.externalAdReply || d.contextInfo?.externalAdReply || null;
    events.push({
      type: "inbound",
      waId,
      name: d.pushName || "",
      messageId: String(key.id || ""),
      timestamp: Number(d.messageTimestamp) || 0,
      kind,
      text,
      mediaId,
      referral: ref ? { headline: ref.title || "", body: ref.body || "", sourceUrl: ref.sourceUrl || "" } : null,
    });
  }
  return events;
}

// Webhook → liste simple d'événements.
export function parseWebhook(payload) {
  const events = [];
  for (const entry of payload?.entry || []) {
    for (const change of entry?.changes || []) {
      const value = change?.value || {};
      const names = new Map((value.contacts || []).map((c) => [c.wa_id, c?.profile?.name || ""]));
      if (change.field === "messages" || !change.field) {
        for (const m of value.messages || []) {
          events.push({
            type: "inbound",
            waId: String(m.from || ""),
            name: names.get(m.from) || "",
            messageId: String(m.id || ""),
            timestamp: Number(m.timestamp) || 0,
            kind: m.type,
            text: m.text?.body || m.button?.text || m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || m.image?.caption || "",
            mediaId: m.audio?.id || m.image?.id || m.video?.id || m.document?.id || "",
            referral: m.referral ? { headline: m.referral.headline || "", body: m.referral.body || "", sourceUrl: m.referral.source_url || "" } : null,
          });
        }
      }
      // Coexistence : message envoyé par Mandione depuis l'appli WhatsApp Business.
      if (change.field === "smb_message_echoes") {
        for (const m of value.message_echoes || []) {
          events.push({ type: "echo", waId: String(m.to || ""), messageId: String(m.id || ""), kind: m.type, text: m.text?.body || "" });
        }
      }
    }
  }
  return events;
}

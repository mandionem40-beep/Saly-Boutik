import crypto from "node:crypto";
import { deliverableUrl } from "@/lib/cloud-upload";
import { secrets } from "base44:runtime";
import { decryptCredentials } from "@/lib/payment-vault.server";

// Stockage des images sur Cloudinary. Les clés viennent de l'administration
// (Paramètres → Images, chiffrées en base) ou, à défaut, des variables
// d'environnement CLOUDINARY_URL / CLOUDINARY_CLOUD_NAME + _API_KEY + _API_SECRET.
// Sans configuration, l'application continue d'utiliser le stockage Supabase.

export const CLOUDINARY_RECORD = "CLOUDINARY";
export const CLOUDINARY_FOLDER = "saly-boutik";
export const ALLOWED_FORMATS =
  "jpg,jpeg,jpe,jfif,png,apng,webp,gif,heic,heif,avif,bmp,tif,tiff,svg,ico,jp2,jxl,psd,dng," +
  "mp4,mov,webm,m4v,3gp,3g2,mkv,avi,mpeg,mpg,ogv,ts,m2ts,mts,flv,wmv,hevc";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

function envCredentials() {
  const url = String(secrets.get("CLOUDINARY_URL") || "").trim();
  const match = /^cloudinary:\/\/([^:]+):([^@]+)@([^/?#]+)/.exec(url);
  if (match) return { apiKey: match[1], apiSecret: match[2], cloudName: match[3] };
  return {
    cloudName: String(secrets.get("CLOUDINARY_CLOUD_NAME") || "").trim(),
    apiKey: String(secrets.get("CLOUDINARY_API_KEY") || "").trim(),
    apiSecret: String(secrets.get("CLOUDINARY_API_SECRET") || "").trim(),
  };
}

export async function cloudinaryRecord(base44) {
  const page = await base44.asServiceRole.entities.PaymentProvider.filter({ provider: CLOUDINARY_RECORD }, { limit: 1 });
  return rows(page)[0] || null;
}

let cache = { at: 0, value: null };

/** Configuration effective (mise en cache 60 s pour ne pas relire la base à chaque photo). */
export async function cloudinaryConfig(base44, { fresh = false } = {}) {
  if (!fresh && cache.value && Date.now() - cache.at < 60_000) return cache.value;
  const record = await cloudinaryRecord(base44).catch(() => null);
  const stored = record?.credentials_enc ? decryptCredentials(record.credentials_enc) || {} : {};
  const env = envCredentials();
  const value = {
    cloudName: String(stored.cloudName || env.cloudName || "").trim(),
    apiKey: String(stored.apiKey || env.apiKey || "").trim(),
    apiSecret: String(stored.apiSecret || env.apiSecret || "").trim(),
    disabled: record?.status === "DISABLED",
    // Clés refusées au dernier test : on n'essaie pas Cloudinary à chaque photo.
    failing: record?.status === "ERROR",
    source: stored.cloudName ? "admin" : env.cloudName ? "env" : "",
    record,
  };
  value.configured = Boolean(value.cloudName && value.apiKey && value.apiSecret);
  value.enabled = value.configured && !value.disabled && !value.failing;
  cache = { at: Date.now(), value };
  return value;
}

export function resetCloudinaryCache() {
  cache = { at: 0, value: null };
}

/** Signature Cloudinary : paramètres triés « a=1&b=2 » + secret, en SHA-1. */
export function signParams(params, apiSecret) {
  const base = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== "")
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(base + apiSecret).digest("hex");
}

export function monthFolder(sub = "") {
  const month = new Date().toISOString().slice(0, 7);
  return [CLOUDINARY_FOLDER, sub, month].filter(Boolean).join("/");
}

/** Paramètres signés pour un envoi direct depuis le navigateur. */
export function uploadTicket(config, { folder = monthFolder() } = {}) {
  const params = { allowed_formats: ALLOWED_FORMATS, folder, timestamp: Math.floor(Date.now() / 1000) };
  return {
    provider: "cloudinary",
    url: `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/auto/upload`,
    fields: { ...params, api_key: config.apiKey, signature: signParams(params, config.apiSecret) },
  };
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

/**
 * Envoi côté serveur. `source` : un File/Blob, une data URL ou une URL publique
 * (Cloudinary va alors chercher l'image lui-même).
 */
export async function uploadToCloudinary(config, source, { folder = monthFolder(), publicId } = {}) {
  const params = { allowed_formats: ALLOWED_FORMATS, folder, timestamp: Math.floor(Date.now() / 1000) };
  if (publicId) params.public_id = publicId;
  const form = new FormData();
  Object.entries(params).forEach(([key, value]) => form.append(key, String(value)));
  form.append("api_key", config.apiKey);
  form.append("signature", signParams(params, config.apiSecret));
  form.append("file", source);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/auto/upload`, {
    method: "POST",
    body: form,
  });
  const data = await readJson(response);
  if (!response.ok || !data?.secure_url) {
    throw Object.assign(new Error(data?.error?.message || `Cloudinary a refusé l'image (code ${response.status}).`), {
      status: response.status === 401 ? 401 : 502,
    });
  }
  return { url: deliverableUrl(data), publicId: data.public_id, bytes: data.bytes };
}

/** Vérifie les clés auprès de Cloudinary (API d'administration, sans rien envoyer). */
export async function pingCloudinary(config) {
  const auth = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString("base64");
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/usage`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await readJson(response);
  if (!response.ok) {
    throw Object.assign(new Error(data?.error?.message || `Clés refusées par Cloudinary (code ${response.status}).`), {
      status: 400,
    });
  }
  const credits = data?.credits || {};
  return {
    plan: data?.plan || "",
    storageBytes: Number(data?.storage?.usage || 0),
    bandwidthBytes: Number(data?.bandwidth?.usage || 0),
    creditsUsed: credits.usage ?? null,
    creditsLimit: credits.limit ?? null,
    resources: Number(data?.resources || 0),
  };
}

/**
 * Stockage d'une image côté serveur : Cloudinary si configuré, sinon le
 * stockage Supabase. Renvoie toujours une URL publique.
 */
export async function storeFile(base44, file, { folder } = {}) {
  const config = await cloudinaryConfig(base44).catch(() => null);
  if (config?.enabled) {
    try {
      const { url } = await uploadToCloudinary(config, file, { folder: folder || monthFolder() });
      return url;
    } catch (error) {
      console.warn("[cloudinary] envoi impossible, repli sur Supabase :", error?.message);
    }
  }
  const { file_url } = await base44.asServiceRole.integrations.Core.UploadPublicFile({ file });
  return file_url;
}

import { secrets } from "base44:runtime";
import crypto from "node:crypto";

// Coffre des identifiants de paiement : chiffrement AES-256-GCM, côté serveur
// uniquement. La clé maître vient de la variable PAYMENT_CONFIG_KEY ; à défaut
// une clé dérivée stable est utilisée (la variable reste recommandée en production).
const FALLBACK_PEPPER = "saly-boutik-payment-vault-v1";

function masterKey() {
  const configured = String(secrets.get("PAYMENT_CONFIG_KEY") || "").trim();
  // Identifiant de l'ancienne application : garde lisibles les clés déjà enregistrées.
  const appId = String(secrets.get("BASE44_APP_ID") || "6b01b765c3a1aa836ab0f75a").trim();
  const material = configured.length >= 16 ? configured : `${FALLBACK_PEPPER}:${appId}`;
  return crypto.createHash("sha256").update(material).digest();
}

export function encryptCredentials(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", masterKey(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value || {}), "utf8"), cipher.final()]);
  return `v1:${iv.toString("base64")}:${cipher.getAuthTag().toString("base64")}:${body.toString("base64")}`;
}

export function decryptCredentials(payload) {
  try {
    const [version, iv, tag, body] = String(payload || "").split(":");
    if (version !== "v1" || !iv || !tag || !body) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", masterKey(), Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    const clear = Buffer.concat([decipher.update(Buffer.from(body, "base64")), decipher.final()]);
    return JSON.parse(clear.toString("utf8"));
  } catch {
    return null;
  }
}

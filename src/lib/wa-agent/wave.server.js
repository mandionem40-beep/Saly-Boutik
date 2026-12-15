import { createHmac, timingSafeEqual } from "node:crypto";

// Wave Business (Checkout API) : lien de paiement Wave pour les commandes de l'agent.
// Clé créée par un admin dans business.wave.com → Développeurs ; secret du webhook au même endroit.

const API = "https://api.wave.com/v1";

export function waveConfig() {
  const key = String(process.env.WAVE_API_KEY || "").trim();
  return { apiKey: key, webhookSecret: String(process.env.WAVE_WEBHOOK_SECRET || "").trim(), enabled: Boolean(key) };
}

async function call(cfg, method, path, body) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Wave ${response.status} : ${String(data?.message || data?.code || "").slice(0, 200)}`);
  return data;
}

export async function createWaveCheckout(cfg, { amount, reference, successUrl, errorUrl }) {
  const session = await call(cfg, "POST", "/checkout/sessions", {
    amount: String(Math.round(Number(amount))),
    currency: "XOF",
    success_url: successUrl,
    error_url: errorUrl,
    client_reference: String(reference).slice(0, 255),
  });
  return { id: session.id, url: session.wave_launch_url };
}

export async function getWaveCheckout(cfg, id) {
  return call(cfg, "GET", `/checkout/sessions/${encodeURIComponent(id)}`);
}

// En-tête Wave-Signature : "t=<horodatage>,v1=<hex>[,v1=<hex>]" ; HMAC-SHA256(secret, t + corps brut).
export function verifyWaveSignature(rawBody, header, secret, toleranceSec = 300) {
  if (!header || !secret) return false;
  const parts = String(header).split(",").map((p) => p.trim());
  const t = parts.find((p) => p.startsWith("t="))?.slice(2);
  const sigs = parts.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3).toLowerCase());
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSec) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}${rawBody}`).digest("hex"));
  return sigs.some((s) => {
    const b = Buffer.from(s);
    return b.length === expected.length && timingSafeEqual(b, expected);
  });
}

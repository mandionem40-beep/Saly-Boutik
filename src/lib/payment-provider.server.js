import { secrets } from "base44:runtime";
import { providerSpec } from "@/lib/payment-providers";
import { decryptCredentials } from "@/lib/payment-vault.server";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

export async function providerRecord(base44, providerId) {
  const page = await base44.asServiceRole.entities.PaymentProvider.filter(
    { provider: providerId },
    { limit: 1 }
  );
  return rows(page)[0] || null;
}

export async function allProviderRecords(base44) {
  const list = rows(await base44.asServiceRole.entities.PaymentProvider.list({ limit: 50 }));
  return list.reduce((map, record) => ({ ...map, [record.provider]: record }), {});
}

// Repli : les clés déclarées dans les variables d'environnement restent
// utilisées tant qu'aucune clé n'a été enregistrée depuis l'administration.
function envCredentials(providerId) {
  if (providerId === "PAYTECH") {
    return {
      apiKey: String(secrets.get("PAYTECH_API_KEY") || "").trim(),
      apiSecret: String(secrets.get("PAYTECH_API_SECRET") || "").trim(),
    };
  }
  if (providerId === "PAYDUNYA") {
    return {
      masterKey: String(secrets.get("PAYDUNYA_MASTER_KEY") || "").trim(),
      privateKey: String(secrets.get("PAYDUNYA_PRIVATE_KEY") || "").trim(),
      token: String(secrets.get("PAYDUNYA_TOKEN") || "").trim(),
    };
  }
  if (providerId === "CHARIOW") {
    return {
      apiKey: String(secrets.get("CHARIOW_API_KEY") || "").trim(),
      pulseSecret: String(secrets.get("CHARIOW_PULSE_SECRET") || "").trim(),
    };
  }
  if (providerId === "SASPAY") {
    return {
      apiKey: String(secrets.get("SASPAY_API_KEY") || "").trim(),
      webhookSecret: String(secrets.get("SASPAY_WEBHOOK_SECRET") || "").trim(),
    };
  }
  return {};
}

export function credentialsFromRecord(record, providerId) {
  const stored = record?.credentials_enc ? decryptCredentials(record.credentials_enc) : null;
  const fallback = envCredentials(providerId);
  const spec = providerSpec(providerId);
  const merged = {};
  (spec?.fields || []).forEach((field) => {
    merged[field.key] = String(stored?.[field.key] || fallback[field.key] || "").trim();
  });
  return merged;
}

export function credentialsComplete(providerId, credentials) {
  const spec = providerSpec(providerId);
  if (!spec || !spec.fields.length) return false;
  return spec.fields.every((field) => String(credentials?.[field.key] || "").length > 0);
}

export function providerUrls(record) {
  return {
    ipn: String(record?.ipn_url || "").trim(),
    success: String(record?.success_url || "").trim(),
    cancel: String(record?.cancel_url || "").trim(),
  };
}

// Journal des modifications : jamais la moindre valeur de clé.
export async function logProviderChange(base44, { provider, action, actor = "", note = "" }) {
  try {
    await base44.asServiceRole.entities.PaymentProviderLog.create({
      provider,
      action,
      actor: String(actor || "").slice(0, 120),
      note: String(note || "").slice(0, 300),
    });
  } catch {
    /* le journal ne bloque jamais l'action demandée */
  }
}

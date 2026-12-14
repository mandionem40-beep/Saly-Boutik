import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getRequest } from "@tanstack/react-start/server";
import { requireUser } from "@/lib/auth-middleware";
import { ONLINE_PROVIDER_IDS, PAYMENT_PROVIDERS, providerSpec } from "@/lib/payment-providers";
import {
  allProviderRecords,
  credentialsComplete,
  credentialsFromRecord,
  logProviderChange,
  providerRecord,
} from "@/lib/payment-provider.server";
import { encryptCredentials } from "@/lib/payment-vault.server";
import { createPaydunyaCheckout, paydunyaConfig } from "@/lib/paydunya.server";
import { createPaytechCheckout, loadPaymentSettings, paytechConfig } from "@/lib/paytech.server";
import { chariowConfig, checkChariowStore } from "@/lib/chariow.server";
import { checkSaspayKeys, saspayConfig, saspayProblem } from "@/lib/saspay.server";
import { envSettingKey, ipnUrlFor, normalizeProvider } from "@/lib/payments.server";

const envPatch = (provider, env) => {
  const key = envSettingKey(provider);
  return key ? { [key]: env } : {};
};

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

function requestOrigin() {
  try {
    const request = getRequest();
    if (!request?.url) return "";
    const url = new URL(request.url);
    return `${url.protocol}//${url.host}`;
  } catch {
    return "";
  }
}

function adminOnly(user) {
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
  }
}

async function patchSettings(base44, patch) {
  const settings = await loadPaymentSettings(base44);
  if (settings?.id) return base44.asServiceRole.entities.Settings.update(settings.id, patch);
  return base44.asServiceRole.entities.Settings.create(patch);
}

// État complet pour l'écran d'administration : jamais de secret, seulement des
// empreintes masquées (4 derniers caractères) et des statuts.
export const getPaymentProvidersStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    const settings = await loadPaymentSettings(base44);
    const records = await allProviderRecords(base44);
    const active = normalizeProvider(settings?.payment_provider);
    const origin = requestOrigin();
    const logs = rows(
      await base44.asServiceRole.entities.PaymentProviderLog.list({ sort: "-created_date", limit: 8 })
    );

    return {
      activeProvider: active,
      paymentsEnabled: settings?.payments_enabled !== false,
      providers: PAYMENT_PROVIDERS.map((spec) => {
        const record = records[spec.id] || null;
        const credentials = spec.available ? credentialsFromRecord(record, spec.id) : {};
        const configured = spec.available && credentialsComplete(spec.id, credentials);
        const disabled = record?.status === "DISABLED";
        let status = record?.status || "NOT_CONFIGURED";
        if (!configured && !disabled) status = "NOT_CONFIGURED";
        if (configured && status === "NOT_CONFIGURED") status = "CONFIGURED";
        return {
          id: spec.id,
          label: spec.label,
          available: spec.available,
          reason: spec.reason || "",
          verification: spec.verification || "",
          setup: spec.setup || "",
          currency: record?.currency || spec.currency,
          env: record?.env || "test",
          configured,
          disabled,
          status,
          isActive: configured && !disabled && active === spec.id,
          fields: (spec.fields || []).map((field) => ({
            key: field.key,
            label: field.label,
            hint: String(credentials[field.key] || "").slice(-4),
          })),
          ipnUrl: record?.ipn_url || (spec.available ? ipnUrlFor(spec.id, origin) : ""),
          autoIpnUrl: spec.available ? ipnUrlFor(spec.id, origin) : "",
          ipnUrlCustom: record?.ipn_url || "",
          successUrl: record?.success_url || "",
          cancelUrl: record?.cancel_url || "",
          lastTestAt: record?.last_test_at || "",
          lastTestMessage: record?.last_test_message || "",
        };
      }),
      logs: logs.map((log) => ({
        id: log.id,
        provider: log.provider,
        action: log.action,
        actor: log.actor || "",
        note: log.note || "",
        at: log.created_date,
      })),
    };
  });

// Enregistrement : les champs vides conservent la valeur déjà enregistrée.
export const savePaymentProvider = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      provider: z.enum(ONLINE_PROVIDER_IDS),
      env: z.enum(["test", "prod"]),
      credentials: z.record(z.string(), z.string().max(400)).optional(),
      ipnUrl: z.string().trim().max(300).optional(),
      successUrl: z.string().trim().max(300).optional(),
      cancelUrl: z.string().trim().max(300).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    const spec = providerSpec(data.provider);
    const record = await providerRecord(base44, data.provider);
    const merged = { ...credentialsFromRecord(record, data.provider) };

    (spec.fields || []).forEach((field) => {
      const value = String(data.credentials?.[field.key] || "").trim();
      if (value) merged[field.key] = value;
    });

    const configured = credentialsComplete(data.provider, merged);
    let status = "NOT_CONFIGURED";
    if (configured) {
      if (record?.status === "ACTIVE") status = "ACTIVE";
      else if (record?.status === "DISABLED") status = "DISABLED";
      else status = "CONFIGURED";
    }

    const patch = {
      provider: data.provider,
      label: spec.label,
      env: data.env,
      currency: spec.currency,
      credentials_enc: encryptCredentials(merged),
      ipn_url: data.ipnUrl || "",
      success_url: data.successUrl || "",
      cancel_url: data.cancelUrl || "",
      status,
      updated_by: context.user.email || "",
    };

    if (record) await base44.asServiceRole.entities.PaymentProvider.update(record.id, patch);
    else await base44.asServiceRole.entities.PaymentProvider.create(patch);

    await logProviderChange(base44, {
      provider: data.provider,
      action: "save",
      actor: context.user.email,
      note: `Configuration enregistrée · environnement ${data.env}`,
    });

    return { ok: true, configured };
  });

// Test réel : un lien de 100 FCFA est créé chez le fournisseur. Aucun débit,
// aucune commande, aucun changement de forfait.
export const testPaymentProvider = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ provider: z.enum(ONLINE_PROVIDER_IDS) }))
  .handler(async ({ data, context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    const record = await providerRecord(base44, data.provider);
    if (!record) {
      throw Object.assign(new Error("Enregistrez d'abord la configuration."), { status: 400 });
    }

    const settings = await loadPaymentSettings(base44);
    const origin = requestOrigin();
    const reference = `TEST-${Date.now()}`;
    const ipn = record.ipn_url || ipnUrlFor(data.provider, origin);

    try {
      if (data.provider === "PAYTECH") {
        const config = await paytechConfig(base44, settings);
        if (!config.configured) throw new Error("Clés PayTech incomplètes.");
        await createPaytechCheckout(config, {
          item_name: "Test de connexion Saly Boutik",
          item_price: 100,
          ref_command: reference,
          command_name: "Test de connexion Saly Boutik",
          ipn_url: ipn,
          success_url: `${origin}/admin/parametres`,
          cancel_url: `${origin}/admin/parametres`,
          custom_field: Buffer.from(JSON.stringify({ test: true })).toString("base64"),
        });
      } else if (data.provider === "SASPAY") {
        const config = await saspayConfig(base44, settings);
        const problem = saspayProblem(config);
        if (problem) throw new Error(problem);
        if (!config.configured) throw new Error("SasPay est désactivé : réactivez-le avant de tester.");
        await checkSaspayKeys(config, origin);
      } else if (data.provider === "CHARIOW") {
        const config = await chariowConfig(base44, settings);
        if (!config.configured) throw new Error("Clé API ou secret Pulse Chariow manquant.");
        await checkChariowStore(config);
      } else {
        const config = await paydunyaConfig(base44, settings);
        if (!config.configured) throw new Error("Clés PayDunya incomplètes.");
        await createPaydunyaCheckout(config, {
          amount: 100,
          description: "Test de connexion Saly Boutik",
          orderNumber: reference,
          ipnUrl: ipn,
          successUrl: `${origin}/admin/parametres`,
          cancelUrl: `${origin}/admin/parametres`,
          websiteUrl: origin,
          customData: { test: true },
        });
      }

      await base44.asServiceRole.entities.PaymentProvider.update(record.id, {
        status: record.status === "ACTIVE" ? "ACTIVE" : "TESTED",
        last_test_at: new Date().toISOString(),
        last_test_message: "Clés acceptées par le fournisseur.",
      });
      await logProviderChange(base44, {
        provider: data.provider,
        action: "test_ok",
        actor: context.user.email,
        note: `Lien de test accepté · ${record.env}`,
      });
      return { ok: true, message: "Connexion vérifiée : les clés sont acceptées." };
    } catch (error) {
      const message = String(error?.message || "Connexion refusée").slice(0, 300);
      await base44.asServiceRole.entities.PaymentProvider.update(record.id, {
        status: "ERROR",
        last_test_at: new Date().toISOString(),
        last_test_message: message,
      });
      await logProviderChange(base44, {
        provider: data.provider,
        action: "test_failed",
        actor: context.user.email,
        note: message,
      });
      return { ok: false, message };
    }
  });

// Activation : le fournisseur devient celui utilisé par tout le backend
// (abonnements, commandes, notifications IPN).
export const activatePaymentProvider = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ provider: z.enum(ONLINE_PROVIDER_IDS) }))
  .handler(async ({ data, context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    const record = await providerRecord(base44, data.provider);
    if (!record) {
      throw Object.assign(new Error("Enregistrez d'abord la configuration."), { status: 400 });
    }
    const credentials = credentialsFromRecord(record, data.provider);
    if (!credentialsComplete(data.provider, credentials)) {
      throw Object.assign(new Error("Clés incomplètes : enregistrez toutes les clés demandées."), { status: 400 });
    }

    const env = record.env === "prod" ? "prod" : "test";
    await patchSettings(base44, {
      payment_provider: data.provider,
      payments_enabled: true,
      ...envPatch(data.provider, env),
    });

    const records = Object.values(await allProviderRecords(base44));
    const others = records.filter((item) => item.provider !== data.provider && item.status === "ACTIVE");
    if (others.length) {
      await base44.asServiceRole.entities.PaymentProvider.bulkUpdate(
        others.map((item) => ({
          id: item.id,
          status: item.credentials_enc ? "CONFIGURED" : "NOT_CONFIGURED",
        }))
      );
    }
    await base44.asServiceRole.entities.PaymentProvider.update(record.id, { status: "ACTIVE" });

    await logProviderChange(base44, {
      provider: data.provider,
      action: "activate",
      actor: context.user.email,
      note: `Fournisseur actif · environnement ${env}`,
    });
    return { ok: true };
  });

// Désactivation : le fournisseur ne peut plus encaisser. Si c'était le
// fournisseur actif, un autre fournisseur prêt prend le relais.
export const deactivatePaymentProvider = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ provider: z.enum(ONLINE_PROVIDER_IDS) }))
  .handler(async ({ data, context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    const record = await providerRecord(base44, data.provider);
    if (!record) {
      throw Object.assign(new Error("Aucune configuration à désactiver."), { status: 400 });
    }

    await base44.asServiceRole.entities.PaymentProvider.update(record.id, { status: "DISABLED" });

    const settings = await loadPaymentSettings(base44);
    if (normalizeProvider(settings?.payment_provider) === data.provider && settings?.id) {
      const records = Object.values(await allProviderRecords(base44));
      const fallback = records.find(
        (item) =>
          item.provider !== data.provider &&
          item.status !== "DISABLED" &&
          credentialsComplete(item.provider, credentialsFromRecord(item, item.provider))
      );
      if (fallback) {
        await patchSettings(base44, {
          payment_provider: fallback.provider,
          payments_enabled: true,
          ...envPatch(fallback.provider, fallback.env === "prod" ? "prod" : "test"),
        });
        await base44.asServiceRole.entities.PaymentProvider.update(fallback.id, { status: "ACTIVE" });
      }
    }

    await logProviderChange(base44, {
      provider: data.provider,
      action: "deactivate",
      actor: context.user.email,
      note: "Fournisseur désactivé",
    });
    return { ok: true };
  });

export const setPaymentsEnabled = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data, context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    await patchSettings(base44, { payments_enabled: data.enabled });
    await logProviderChange(base44, {
      provider: "GLOBAL",
      action: "toggle",
      actor: context.user.email,
      note: data.enabled ? "Paiement en ligne activé" : "Paiement en ligne désactivé",
    });
    return { ok: true };
  });

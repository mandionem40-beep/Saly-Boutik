import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { encryptCredentials } from "@/lib/payment-vault.server";
import { supabaseAdmin } from "@/lib/supabase-admin.server";
import {
  CLOUDINARY_RECORD,
  cloudinaryConfig,
  cloudinaryRecord,
  monthFolder,
  pingCloudinary,
  resetCloudinaryCache,
  uploadToCloudinary,
} from "@/lib/cloudinary.server";

function adminOnly(user) {
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
  }
}

const mask = (value) => (value ? `••••${String(value).slice(-4)}` : "");

// ------------------------------------------------------------- Administration

export const getMediaSettings = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context.user);
    const config = await cloudinaryConfig(context.getBase44(), { fresh: true });
    return {
      configured: config.configured,
      enabled: config.enabled,
      failing: config.failing,
      disabled: config.disabled,
      source: config.source,
      cloudName: config.cloudName,
      apiKeyMasked: mask(config.apiKey),
      apiSecretMasked: mask(config.apiSecret),
      lastTestAt: config.record?.last_test_at || "",
      lastTestMessage: config.record?.last_test_message || "",
    };
  });

export const saveMediaSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      cloudName: z.string().trim().max(80).optional(),
      apiKey: z.string().trim().max(120).optional(),
      apiSecret: z.string().trim().max(200).optional(),
      enabled: z.boolean().optional(),
    })
  )
  .handler(async ({ data, context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    const current = await cloudinaryConfig(base44, { fresh: true });
    const merged = {
      cloudName: data.cloudName || current.cloudName,
      apiKey: data.apiKey || current.apiKey,
      apiSecret: data.apiSecret || current.apiSecret,
    };
    if (merged.cloudName && !/^[a-z0-9_-]+$/i.test(merged.cloudName)) {
      throw Object.assign(new Error("Le « Cloud name » ne contient que des lettres, chiffres, - et _."), { status: 400 });
    }
    const record = await cloudinaryRecord(base44);
    const configured = Boolean(merged.cloudName && merged.apiKey && merged.apiSecret);
    const patch = {
      provider: CLOUDINARY_RECORD,
      label: "Cloudinary",
      credentials_enc: encryptCredentials(merged),
      status: !configured ? "NOT_CONFIGURED" : data.enabled === false ? "DISABLED" : "ACTIVE",
      updated_by: context.user.email || "",
    };
    if (record) await base44.asServiceRole.entities.PaymentProvider.update(record.id, patch);
    else await base44.asServiceRole.entities.PaymentProvider.create(patch);
    resetCloudinaryCache();
    return { ok: true, configured };
  });

export const testMediaSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    const config = await cloudinaryConfig(base44, { fresh: true });
    if (!config.configured) throw Object.assign(new Error("Renseigne d'abord le Cloud name, l'API key et l'API secret."), { status: 400 });
    let message;
    let ok = true;
    let usage = null;
    try {
      usage = await pingCloudinary(config);
      message = `Connexion réussie${usage.plan ? ` · offre ${usage.plan}` : ""} · ${usage.resources} fichier(s) stocké(s).`;
    } catch (error) {
      ok = false;
      message = error.message;
    }
    if (config.record?.id) {
      const status = config.disabled ? "DISABLED" : ok ? "ACTIVE" : "ERROR";
      await base44.asServiceRole.entities.PaymentProvider.update(config.record.id, {
        last_test_at: new Date().toISOString(),
        last_test_message: (ok ? message : `Échec : ${message}`).slice(0, 300),
        status,
      });
      resetCloudinaryCache();
    }
    return { ok, message, usage };
  });

// ---------------------------------------------------------- Migration

// Images à rapatrier : stockage Supabase, anciens fichiers Base44, photos de démonstration.
const MIGRATABLE = [
  /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/uploads\//i,
  /^https:\/\/media\.base44\.com\//i,
  /^https:\/\/base44\.app\/api\/apps\/[^/]+\/files\//i,
  /^https:\/\/images\.unsplash\.com\//i,
];
const TABLES = [
  "business",
  "business_product",
  "business_promotion",
  "business_story",
  "business_update",
  "business_page_draft",
  "business_review",
  "offer",
  "app_settings",
];
const URL_RE = /https:\/\/[^\s"'<>\\)]+/g;

function collectUrls(value, found) {
  if (typeof value === "string") {
    (value.match(URL_RE) || []).forEach((url) => {
      if (MIGRATABLE.some((re) => re.test(url))) found.add(url);
    });
  } else if (Array.isArray(value)) value.forEach((item) => collectUrls(item, found));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collectUrls(item, found));
}

function replaceUrls(value, map) {
  if (typeof value === "string") {
    let next = value;
    map.forEach((to, from) => {
      if (next.includes(from)) next = next.split(from).join(to);
    });
    return next;
  }
  if (Array.isArray(value)) return value.map((item) => replaceUrls(item, map));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceUrls(item, map)]));
  }
  return value;
}

async function scan(db) {
  const all = [];
  for (const table of TABLES) {
    const { data, error } = await db.from(table).select("*").limit(5000);
    if (error) continue;
    (data || []).forEach((row) => {
      const found = new Set();
      collectUrls(row, found);
      if (found.size) all.push({ table, row, urls: [...found] });
    });
  }
  return all;
}

/**
 * Copie par lots les images existantes vers Cloudinary puis remplace leurs
 * adresses en base. À relancer tant qu'il en reste (`remaining`).
 */
export const migrateImagesToCloudinary = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ batch: z.number().int().min(1).max(25).optional() }))
  .handler(async ({ data, context }) => {
    adminOnly(context.user);
    const base44 = context.getBase44();
    const config = await cloudinaryConfig(base44, { fresh: true });
    if (!config.enabled) throw Object.assign(new Error("Active d'abord Cloudinary."), { status: 400 });

    const db = supabaseAdmin();
    const pending = await scan(db);
    const unique = [...new Set(pending.flatMap((item) => item.urls))];
    const batch = unique.slice(0, data.batch || 12);

    const map = new Map();
    const failed = [];
    await Promise.all(
      batch.map(async (url) => {
        try {
          const { url: next } = await uploadToCloudinary(config, url, { folder: monthFolder("import") });
          map.set(url, next);
        } catch (error) {
          failed.push({ url, error: error.message });
        }
      })
    );

    let rowsUpdated = 0;
    for (const item of pending) {
      if (!item.urls.some((url) => map.has(url))) continue;
      const patch = {};
      Object.entries(item.row).forEach(([key, value]) => {
        const next = replaceUrls(value, map);
        if (JSON.stringify(next) !== JSON.stringify(value)) patch[key] = next;
      });
      if (!Object.keys(patch).length) continue;
      const { error } = await db.from(item.table).update(patch).eq("id", item.row.id);
      if (!error) rowsUpdated += 1;
    }

    // Les images qui échouent sont laissées en place (elles restent affichées).
    const remaining = Math.max(0, unique.length - map.size - failed.length);
    return { migrated: map.size, failed, rowsUpdated, remaining, total: unique.length };
  });

/** Nombre d'images encore hors de Cloudinary (pour l'écran d'administration). */
export const countImagesToMigrate = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context.user);
    const pending = await scan(supabaseAdmin());
    return { total: new Set(pending.flatMap((item) => item.urls)).size };
  });

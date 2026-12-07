import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { withinLimit } from "@/lib/security.server";

const rows = (r) => (Array.isArray(r) ? r : r?.items || []);

// Enregistre une installation de l'application (une seule fois par appareil).
export const trackAppInstall = createServerFn({ method: "POST" })
  .validator(
    z.object({
      deviceKey: z.string().trim().min(8).max(60),
      platform: z.enum(["ios", "android", "desktop"]),
      path: z.string().trim().max(120).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    if (!withinLimit("install", { limit: 20, windowMs: 60_000 })) return { ok: true, throttled: true };
    const base44 = context.getBase44();
    const existing = rows(await base44.asServiceRole.entities.AppInstall.filter({ device_key: data.deviceKey }, { limit: 1 }))[0];
    if (existing) return { ok: true, duplicate: true };

    await base44.asServiceRole.entities.AppInstall.create({ device_key: data.deviceKey, platform: data.platform, path: data.path || "/" });
    return { ok: true };
  });

// Nombre d'appareils ayant installé l'application, par système.
export const getInstallStats = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const installs = rows(await base44.asServiceRole.entities.AppInstall.list({ sort: "-created_date", limit: 5000 }));
    const count = (platform) => installs.filter((i) => i.platform === platform).length;
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    return {
      total: installs.length,
      ios: count("ios"),
      android: count("android"),
      desktop: count("desktop"),
      last7: installs.filter((i) => new Date(i.created_date).getTime() >= weekAgo).length,
    };
  });

import { pixelIdOf } from "@/lib/meta-pixel";
import { createServerFn } from "@tanstack/react-start";
import { cloudinaryConfig, monthFolder, storeFile, uploadTicket } from "@/lib/cloudinary.server";
import { z } from "zod";
import { pageDataFromBusiness } from "@/lib/business-page";
import { absoluteUrl } from "@/lib/whatsapp-order";
import { isValidPhone } from "@/lib/format";
import { touchLastSeen } from "@/lib/supabase-admin.server";
import { optimizedImage } from "@/lib/image-url";
import { computeStats } from "@/lib/analytics-stats";
import { requireUser } from "@/lib/auth-middleware";
import { merchantSessionBusiness } from "@/lib/merchant-token.server";
import { accessState, activeStories, expireStories, periodOf, planForBusiness, statsEnabledFor, subscriptionState } from "@/lib/plan-limits.server";
import { allowsContentType, allowsPromoBadges, galleryLimit, planValidity } from "@/lib/plan-limits";
import { activityFor } from "@/lib/activity-config";
import { currencyCode } from "@/lib/currencies";
import { normalizeTrustBadges } from "@/lib/trust-badges";
import { normalizeDeliveryOffer } from "@/lib/delivery-offer";
import { hasVariants, normalizeOptions, resolveVariant, syncCombinations } from "@/lib/variants";
import { getRequest } from "@tanstack/react-start/server";
import { rateLimit, secureToken, withinLimit } from "@/lib/security.server";

const rows = (r) => (Array.isArray(r) ? r : r?.items || []);

// Origine publique de la requête : garantit des liens de partage absolus,
// identiques côté serveur et côté navigateur.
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

// Propriétaire connecté de la boutique : seule personne à voir la barre
// « mode aperçu » sur sa page publique. Aucune requête pour un visiteur.
async function callerIsOwner(base44, business) {
  const owner = String(business?.owner_email || "").trim().toLowerCase();
  if (!owner) return false;
  try {
    const request = getRequest();
    if (request && !request.headers.get("authorization")) return false;
    const me = await base44.auth.me();
    return String(me?.email || "").trim().toLowerCase() === owner;
  } catch {
    return false;
  }
}

async function loadSettings(base44) {
  const list = rows(await base44.asServiceRole.entities.Settings.list({ limit: 1 }));
  return list[0] || null;
}

export const getPublicHome = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const base44 = context.getBase44();
  const [offersPage, settings] = await Promise.all([
    base44.asServiceRole.entities.Offer.filter({ is_active: true }, { sort: "sort_order", limit: 20 }),
    loadSettings(base44),
  ]);
  const offers = rows(offersPage).filter((o) => o.is_active !== false);
  return {
    offers: offers.map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      price: o.price,
      monthly_price: o.monthly_price ?? 1500,
      description: o.description,
      features: o.features || [],
      max_products: o.max_products ?? 0,
      max_promotions: o.max_promotions ?? 0,
      stickers: o.stickers ?? 1,
      is_featured: !!o.is_featured,
    })),
    settings: settings
      ? {
          brand_name: settings.brand_name,
          slogan: settings.slogan,
          phone: settings.phone,
          whatsapp: settings.whatsapp,
          email: settings.email,
          address: settings.address,
          instagram: settings.instagram,
          facebook: settings.facebook,
          tiktok: settings.tiktok,
          footer_text: settings.footer_text,
          sales_phone: settings.sales_phone,
          flyer_message: settings.flyer_message,
          secondary_qr_url: settings.secondary_qr_url,
        }
      : null,
  };
});

// Boutiques publiées affichées sur la carte de la page d'accueil.
// Uniquement des informations publiques (aucune donnée personnelle).
export const getMapShops = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const base44 = context.getBase44();
  const page = await base44.asServiceRole.entities.Business.filter({ status: "PUBLISHED" }, { sort: "-created_date", limit: 200 });
  return rows(page)
    .filter((business) => business.page_status !== "SUSPENDED" && business.slug)
    .map((business) => ({
      id: business.id,
      name: business.name,
      slug: business.slug,
      city: business.city || "",
      address: business.address || "",
      maps_url: business.maps_url || "",
      logo: business.logo || "",
      category: business.category || business.activity_category || "",
    }));
});

// Aperçu public et anonyme des statistiques réelles de la plateforme
// (aucune donnée personnelle, uniquement des compteurs agrégés).
export const getLandingStats = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const base44 = context.getBase44();
  const events = rows(await base44.asServiceRole.entities.AnalyticsEvent.filter({}, { sort: "-created_date", limit: 2000 }));

  const to = new Date();
  to.setHours(23, 59, 59, 999);
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - 6);

  const stats = computeStats(events, { from, to });

  return {
    live: stats.total > 0,
    scans: stats.scans,
    views: stats.views,
    clicks: stats.clicks,
    total: stats.total,
    byDay: stats.byDay.map((d) => {
      const date = new Date(`${d.key}T12:00:00`);
      return {
        label: date.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", ""),
        value: d.views + d.scans + d.clicks,
      };
    }),
  };
});

export const resolveQrCode = createServerFn({ method: "GET" })
  .validator(z.object({ code: z.string().trim().min(2).max(60) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const qrPage = await base44.asServiceRole.entities.QrCode.filter({ code: data.code }, { limit: 1 });
    const qr = rows(qrPage)[0];
    if (!qr || qr.status !== "ACTIVE") return null;

    const business = await base44.asServiceRole.entities.Business.get(qr.business_id).catch(() => null);
    if (!business || business.status !== "PUBLISHED") return null;
    if (accessState(business, await planForBusiness(base44, business)).blocked) return null;

    await base44.asServiceRole.entities.QrCode.update(qr.id, {
      scans: (qr.scans || 0) + 1,
      last_scan_at: new Date().toISOString(),
    });

    if (await statsEnabledFor(base44, business)) await base44.asServiceRole.entities.AnalyticsEvent.create({
      business_id: business.id,
      qr_code_id: qr.id,
      event_type: "scan",
      target: "qr",
      path: `/q/${qr.code}`,
      source: "qr",
    });

    return { slug: business.slug, businessName: business.name, destinationPath: qr.destination_path };
  });

export const trackEvent = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60),
      qrCodeId: z.string().trim().max(60).optional(),
      productId: z.string().trim().max(60).optional(),
      productName: z.string().trim().max(120).optional(),
      sessionKey: z.string().trim().max(60).optional(),
      eventType: z.enum(["page_view", "click", "product_view", "product_whatsapp"]),
      target: z.string().trim().max(40).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    if (!withinLimit("track", { limit: 120, windowMs: 60_000 })) return { ok: true, throttled: true };
    const base44 = context.getBase44();
    const business = await base44.asServiceRole.entities.Business.get(data.businessId).catch(() => null);
    if (!business || business.status !== "PUBLISHED") return { ok: false };
    // Statistiques réservées au forfait Premium : rien n'est stocké sinon.
    if (!(await statsEnabledFor(base44, business))) return { ok: true, skipped: true };

    // Une visite n'est comptée qu'une fois par session (30 minutes glissantes).
    if (data.eventType === "page_view" && data.sessionKey) {
      const recent = rows(
        await base44.asServiceRole.entities.AnalyticsEvent.filter(
          { business_id: business.id, event_type: "page_view", session_key: data.sessionKey },
          { sort: "-created_date", limit: 1 }
        )
      )[0];
      if (recent && Date.now() - new Date(recent.created_date).getTime() < 30 * 60 * 1000) {
        return { ok: true, deduped: true };
      }
    }

    await base44.asServiceRole.entities.AnalyticsEvent.create({
      business_id: data.businessId,
      qr_code_id: data.qrCodeId || "",
      product_id: data.productId || "",
      product_name: data.productName || "",
      session_key: data.sessionKey || "",
      event_type: data.eventType,
      target: data.target || "",
      path: data.productId ? `/b/${business.slug}/p/${data.productId}` : `/b/${business.slug}`,
      source: "page",
    });
    return { ok: true };
  });

export const getPublicProduct = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(80), productId: z.string().trim().min(1).max(60) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = rows(await base44.asServiceRole.entities.Business.filter({ slug: data.slug }, { limit: 1 }))[0];
    if (!business || business.status !== "PUBLISHED" || business.page_status === "SUSPENDED") return null;

    const product = await base44.asServiceRole.entities.BusinessProduct.get(data.productId).catch(() => null);
    if (!product || product.business_id !== business.id) return null;
    if (product.is_hidden === true || product.is_available === false) return null;

    const siblings = rows(await base44.asServiceRole.entities.BusinessProduct.filter({ business_id: business.id }, { sort: "sort_order", limit: 300 }));

    const plan = await planForBusiness(base44, business);
    if (accessState(business, plan).blocked) return null;
    const base = pageDataFromBusiness(business, {
      products: siblings,
      promoBadges: plan.promo_badges !== false,
      origin: requestOrigin(),
      freePlan: plan.tier === "free",
      owner: await callerIsOwner(base44, business),
    });
    const mapped = base.products.find((p) => p.id === product.id);
    if (!mapped) return null;

    const related = base.products
      .filter((p) => p.id !== product.id)
      .sort((a, b) => (b.category === mapped.category ? 1 : 0) - (a.category === mapped.category ? 1 : 0))
      .slice(0, 4);

    return { business: base.business, product: mapped, related };
  });

// Vérification du panier avant d'ouvrir WhatsApp : produits, disponibilité,
// prix actuels et quantités sont relus en base. Aucune commande n'est créée :
// le clic WhatsApp reste une prise de contact à confirmer par le commerçant.
export const verifyCart = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().trim().min(1).max(80),
      items: z
        .array(
          z.object({
            productId: z.string().trim().min(1).max(60),
            quantity: z.number().int().min(1).max(99),
            options: z.record(z.string(), z.string().max(40)).optional(),
            customization: z.string().max(300).optional(),
          })
        )
        .min(1)
        .max(50),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = rows(await base44.asServiceRole.entities.Business.filter({ slug: data.slug }, { limit: 1 }))[0];
    if (!business || business.status !== "PUBLISHED" || business.page_status === "SUSPENDED") {
      return { ok: false, issues: [{ reason: "Cette boutique n'est plus disponible." }], lines: [], total: 0 };
    }

    const products = rows(await base44.asServiceRole.entities.BusinessProduct.filter({ business_id: business.id }, { limit: 500 }));
    const byId = new Map(products.map((product) => [product.id, product]));
    const issues = [];
    const lines = [];
    // Liens absolus : le message WhatsApp doit rester cliquable hors du site.
    const origin = requestOrigin();

    data.items.forEach((item) => {
      const product = byId.get(item.productId);
      if (!product) {
        issues.push({ productId: item.productId, reason: "Ce produit n'existe plus dans la boutique." });
        return;
      }
      if (product.is_hidden === true || product.is_available === false) {
        issues.push({ productId: product.id, name: product.name, reason: "n'est plus proposé." });
        return;
      }
      if (product.stock_status === "out_of_stock") {
        issues.push({ productId: product.id, name: product.name, reason: "est indisponible pour le moment." });
        return;
      }
      // Variantes : le prix et la disponibilité sont relus en base pour la
      // combinaison réellement choisie, jamais ceux affichés par le client.
      const variant = resolveVariant({
        options: product.variant_options || [],
        combinations: product.variant_combinations || [],
        selection: item.options || {},
        basePrice: product.price,
      });
      if (hasVariants(product) && !variant.complete) {
        issues.push({ productId: product.id, name: product.name, reason: "demande de choisir la couleur, la taille ou l'option." });
        return;
      }
      if (hasVariants(product) && !variant.available) {
        issues.push({ productId: product.id, name: product.name, reason: "n'est plus disponible dans cette variante." });
        return;
      }

      const price = Number(variant.price ?? product.price);
      if (product.on_quote === true || !Number.isFinite(price) || price < 0) {
        issues.push({ productId: product.id, name: product.name, reason: "est proposé sur devis : contactez directement le commerçant." });
        return;
      }
      const photo = variant.image || product.image || (Array.isArray(product.images) ? product.images[0] : "") || "";
      lines.push({
        productId: product.id,
        name: product.name,
        price,
        quantity: item.quantity,
        image: absoluteUrl(optimizedImage(photo), origin),
        url: absoluteUrl(`/b/${business.slug}/p/${product.id}`, origin),
        details: (product.details || []).filter((detail) => detail && detail.value),
        options: item.options || {},
        customization: item.customization || "",
      });
    });

    const whatsapp = String(business.whatsapp || business.phone || "").replace(/[^\d]/g, "");
    if (!whatsapp) {
      issues.push({ reason: "Le commerçant n'a pas encore renseigné de numéro WhatsApp." });
    }

    return {
      ok: issues.length === 0,
      issues,
      lines,
      total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
      businessName: business.name,
      whatsapp,
    };
  });

async function statsFor(base44, business, from, to) {
  const events = rows(await base44.asServiceRole.entities.AnalyticsEvent.filter({ business_id: business.id }, { sort: "-created_date", limit: 2000 }));
  const stats = computeStats(events, { from: new Date(from), to: new Date(to) });
  return {
    business: {
      id: business.id,
      name: business.name,
      slug: business.slug,
      status: business.status,
      published_at: business.published_at || null,
    },
    stats,
  };
}

export const getBusinessStats = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60),
      from: z.string().trim().min(4).max(40),
      to: z.string().trim().min(4).max(40),
    })
  )
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const business = await base44.asServiceRole.entities.Business.get(data.businessId).catch(() => null);
    if (!business) return null;
    return statsFor(base44, business, data.from, data.to);
  });

export const getMerchantStats = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60).optional(),
      token: z.string().trim().min(8).max(80).nullish(),
      from: z.string().trim().min(4).max(40),
      to: z.string().trim().min(4).max(40),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await resolveMerchantBusiness(base44, data.businessId, data.token);
    if (!business) return null;
    if (!(await planForBusiness(base44, business)).stats_enabled) return { locked: true, business: { id: business.id, name: business.name, slug: business.slug, status: business.status }, stats: null, recent: [] };
    return statsFor(base44, business, data.from, data.to);
  });

export const createMerchantAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ businessId: z.string().trim().min(1).max(60), regenerate: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const business = await base44.asServiceRole.entities.Business.get(data.businessId).catch(() => null);
    if (!business) return null;

    if (business.analytics_token && !data.regenerate) return { token: business.analytics_token };
    const token = secureToken(24);
    await base44.asServiceRole.entities.Business.update(business.id, { analytics_token: token });
    return { token };
  });

export const getPublicBusiness = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const bizPage = await base44.asServiceRole.entities.Business.filter({ slug: data.slug }, { limit: 1 });
    const business = rows(bizPage)[0];
    if (!business) return null;
    if (business.status !== "PUBLISHED" || business.page_status === "SUSPENDED") return null;

    const [productsPage, promosPage, updatesPage] = await Promise.all([
      base44.asServiceRole.entities.BusinessProduct.filter({ business_id: business.id }, { sort: "sort_order", limit: 300 }),
      base44.asServiceRole.entities.BusinessPromotion.filter({ business_id: business.id }, { sort: "-created_date", limit: 20 }),
      base44.asServiceRole.entities.BusinessUpdate.filter({ business_id: business.id, is_published: true }, { sort: "-created_date", limit: 8 }),
    ]);

    // Stories : expiration recalculée côté serveur à chaque lecture, en
    // parallèle des autres requêtes pour ne pas allonger l'affichage.
    const [, plan] = await Promise.all([expireStories(base44, business.id), planForBusiness(base44, business)]);
    // Abonnement non renouvelé (ou période gratuite finie) : boutique hors ligne.
    if (accessState(business, plan).blocked) return null;
    const stories = await activeStories(base44, business.id);
    const visibleStories = plan.max_stories > 0 ? stories.slice(0, plan.max_stories) : [];

    return pageDataFromBusiness(business, {
      products: rows(productsPage),
      promotions: rows(promosPage),
      updates: rows(updatesPage),
      stories: visibleStories,
      cardLayout: plan.card_layout_custom ? plan.card_layout : "",
      categoryLayout: plan.category_layout,
      promoBadges: plan.promo_badges !== false,
      origin: requestOrigin(),
      freePlan: plan.tier === "free",
      owner: await callerIsOwner(base44, business),
    });
  });

// ---------------------------------------------------------------- Espace commerçant

// Champs que le commerçant peut modifier lui-même sur sa page.
const MERCHANT_FIELDS = [
  "name", "tagline", "description", "category", "city", "logo", "cover_image", "phone", "whatsapp", "email", "address", "maps_url",
  "hours", "instagram", "facebook", "tiktok", "snapchat", "youtube", "linkedin", "messenger", "telegram", "pinterest", "x_account",
  "primary_color", "secondary_color", "accent_color", "background_color", "text_color", "button_color", "theme_preset", "hours_config",
  "always_open", "whatsapp_enabled", "currency", "meta_pixel_id", "auto_palette", "delivery_offer", "trust_badges", "banner_badge",
];

const HOUR_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function cleanTime(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ""));
  return match ? `${match[1]}:${match[2]}` : "";
}

/** Horaires vérifiés côté serveur : 7 jours, deux plages et une pause au maximum. */
function sanitizeHours(config) {
  if (!Array.isArray(config)) return [];
  return config
    .slice(0, 7)
    .map((entry) => {
      const day = HOUR_DAYS.includes(entry?.day) ? entry.day : "";
      if (!day) return null;
      const ranges = (Array.isArray(entry?.ranges) ? entry.ranges : [])
        .slice(0, 2)
        .map((range) => ({ open: cleanTime(range?.open) || "09:00", close: cleanTime(range?.close) || "19:00" }));
      const row = { day, closed: entry?.closed === true, ranges: ranges.length ? ranges : [{ open: "09:00", close: "19:00" }] };
      const pauseOpen = cleanTime(entry?.pause?.open);
      const pauseClose = cleanTime(entry?.pause?.close);
      if (pauseOpen && pauseClose) row.pause = { open: pauseOpen, close: pauseClose };
      return row;
    })
    .filter(Boolean);
}

const TARGET_LABELS = {
  whatsapp: "WhatsApp",
  phone: "Téléphone",
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  snapchat: "Snapchat",
  youtube: "YouTube",
  maps: "Localisation",
  catalogue: "Catalogue",
  email: "Email",
  website: "Site web",
  messenger: "Messenger",
  telegram: "Telegram",
  linkedin: "LinkedIn",
};

async function myBusiness(base44, user) {
  if (!user?.email) return null;
  const page = await base44.asServiceRole.entities.Business.filter({ owner_email: user.email }, { limit: 1 });
  return rows(page)[0] || null;
}

function recentActivity(events) {
  return events.slice(0, 12).map((e) => {
    let label = "Activité sur la page";
    if (e.event_type === "scan") label = "QR Code scanné";
    else if (e.event_type === "page_view") label = "Visite de la page";
    else if (e.event_type === "product_view") label = `Produit consulté · ${e.product_name || "Produit"}`;
    else if (e.event_type === "product_whatsapp") label = `Commande WhatsApp · ${e.product_name || "Produit"}`;
    else if (e.event_type === "click") label = `Clic ${TARGET_LABELS[e.target] || e.target || ""}`.trim();
    return { id: e.id, type: e.event_type, label, at: e.created_date };
  });
}

export const getMySpace = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    touchLastSeen(context.user?.email).catch(() => null);
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user);
    if (!business) return null;

    const [productsPage, promosPage, orderPage, qrPage] = await Promise.all([
      base44.asServiceRole.entities.BusinessProduct.filter({ business_id: business.id }, { sort: "sort_order", limit: 300 }),
      base44.asServiceRole.entities.BusinessPromotion.filter({ business_id: business.id }, { sort: "-created_date", limit: 100 }),
      base44.asServiceRole.entities.Order.filter({ business_id: business.id }, { sort: "-created_date", limit: 1 }),
      base44.asServiceRole.entities.QrCode.filter({ business_id: business.id, status: "ACTIVE" }, { sort: "-created_date", limit: 1 }),
    ]);

    const order = rows(orderPage)[0] || null;
    const plan = await planOfBusiness(base44, business);
    const qr = rows(qrPage)[0] || null;

    return {
      business,
      products: rows(productsPage),
      promotions: rows(promosPage),
      qr: qr ? { code: qr.code } : null,
      plan: {
        name: plan.name,
        tier: plan.tier || "free",
        max_products: plan.max_products,
        max_gallery: plan.max_gallery,
        max_categories: plan.max_categories,
        max_promotions: plan.max_promotions,
        max_stories: plan.max_stories,
        max_links: plan.max_links,
        story_types: plan.story_types || [],
        allow_videos: plan.allow_videos === true,
        promo_badges: plan.promo_badges === true,
        catalog_enabled: plan.catalog_enabled,
        custom_theme: plan.custom_theme,
        locked: plan.locked === true,
        pending_plan: plan.pending_plan || "",
        expired_plan: plan.expired_plan || "",
        stats_enabled: plan.stats_enabled === true,
        billing: plan.billing || null,
        vip: plan.vip === true,
      },
      order: order
        ? {
            number: order.order_number,
            offer_name: order.offer_name || "",
            amount: order.amount ?? 0,
            payment_status: order.payment_status || "",
            created_date: order.created_date || "",
          }
        : null,
      validity: periodOf(business, plan),
      subscription: (() => {
        const access = accessState(business, plan);
        return { ...subscriptionState(business, order), ...access, locked: access.blocked };
      })(),
      origin: requestOrigin(),
    };
  });

export const getMyStats = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ from: z.string().trim().min(4).max(40), to: z.string().trim().min(4).max(40) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user);
    if (!business) return null;
    if (!(await planForBusiness(base44, business)).stats_enabled) return { locked: true, business: { id: business.id, name: business.name, slug: business.slug, status: business.status }, stats: null, recent: [] };

    const events = rows(await base44.asServiceRole.entities.AnalyticsEvent.filter({ business_id: business.id }, { sort: "-created_date", limit: 2000 }));

    return {
      business: { id: business.id, name: business.name, slug: business.slug, status: business.status },
      stats: computeStats(events, { from: new Date(data.from), to: new Date(data.to) }),
      recent: recentActivity(events),
    };
  });

export const updateMyBusiness = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ patch: z.record(z.string(), z.any()) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user);
    if (!business) throw Object.assign(new Error("Espace commerçant introuvable"), { status: 403 });

    const clean = {};
    MERCHANT_FIELDS.forEach((key) => {
      if (data.patch[key] !== undefined) clean[key] = data.patch[key];
    });
    if (typeof clean.name === "string") {
      clean.name = clean.name.trim().slice(0, 80);
      if (!clean.name) delete clean.name;
    }
    if (clean.hours_config !== undefined) clean.hours_config = sanitizeHours(clean.hours_config);
    if (clean.always_open !== undefined) clean.always_open = clean.always_open === true;
    // Devise : seul un code connu est enregistré, jamais une valeur inventée.
    if (clean.currency !== undefined) clean.currency = currencyCode(clean.currency);
    // Pixel Meta : uniquement l'identifiant numérique, jamais de code collé.
    if (clean.meta_pixel_id !== undefined) {
      const pixel = pixelIdOf(clean.meta_pixel_id);
      if (String(clean.meta_pixel_id || "").trim() && !pixel) {
        throw Object.assign(new Error("Identifiant de pixel invalide : il contient 15 à 16 chiffres (Gestionnaire d'événements Meta)."), { status: 400 });
      }
      clean.meta_pixel_id = pixel;
    }
    if (clean.auto_palette !== undefined) clean.auto_palette = clean.auto_palette === true;
    if (clean.delivery_offer !== undefined) clean.delivery_offer = normalizeDeliveryOffer(clean.delivery_offer);
    // Badges de confiance : seulement des badges connus, 4 au maximum.
    if (clean.trust_badges !== undefined) clean.trust_badges = normalizeTrustBadges(clean.trust_badges);
    if (clean.banner_badge !== undefined) clean.banner_badge = String(clean.banner_badge || "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!Object.keys(clean).length) return { ok: true };
    const nextPhone = clean.phone !== undefined ? clean.phone : business.phone;
    const nextWhatsapp = clean.whatsapp !== undefined ? clean.whatsapp : business.whatsapp;
    if (!isValidPhone(nextPhone) && !isValidPhone(nextWhatsapp)) {
      throw Object.assign(new Error("Un numéro de téléphone ou WhatsApp valide est obligatoire."), { status: 400 });
    }

    clean.updated_by = context.user.email;
    await base44.asServiceRole.entities.Business.update(business.id, clean);
    return { ok: true };
  });

// Active l'espace personnel d'un commerce : le commerçant devient propriétaire
// du commerce, de ses produits et de ses promotions, et reçoit son invitation.
export const activateMerchantSpace = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ businessId: z.string().trim().min(1).max(60), email: z.string().trim().min(5).max(120) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const email = data.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) {
      throw Object.assign(new Error("Adresse email invalide"), { status: 400 });
    }

    const business = await base44.asServiceRole.entities.Business.get(data.businessId).catch(() => null);
    if (!business) throw Object.assign(new Error("Commerce introuvable"), { status: 404 });

    await base44.asServiceRole.entities.Business.update(business.id, { owner_email: email });
    await Promise.all([
      base44.asServiceRole.entities.BusinessProduct.updateMany({ business_id: business.id }, { $set: { owner_email: email } }),
      base44.asServiceRole.entities.BusinessPromotion.updateMany({ business_id: business.id }, { $set: { owner_email: email } }),
    ]);

    let invited = false;
    try {
      await base44.users.inviteUser(email, "user");
      invited = true;
    } catch {
      invited = false;
    }

    // Message de bienvenue : liens, produits, statistiques et partage.
    const origin = requestOrigin();
    const publicUrl = `${origin}/b/${business.slug}`;
    const spaceUrl = `${origin}/espace`;
    try {
      await base44.asServiceRole.integrations.Core.SendEmail({
        to: email,
        subject: `Votre espace commerçant ${business.name} est prêt`,
        html: `<div style="font-family:Arial,sans-serif;color:#111;line-height:1.6">
          <h2 style="color:#E5242A;margin:0 0 12px">Bienvenue sur Saly Boutik</h2>
          <p>Votre espace de gestion pour <strong>${business.name}</strong> est activé.</p>
          <p><strong>Votre page publique :</strong><br><a href="${publicUrl}">${publicUrl}</a></p>
          <p><strong>Votre espace de gestion :</strong><br><a href="${spaceUrl}">${spaceUrl}</a></p>
          <p>Depuis votre espace, vous pouvez :</p>
          <ul>
            <li>ajouter vos produits et vos promotions selon votre forfait ;</li>
            <li>consulter vos visites, scans QR Code et clics ;</li>
            <li>modifier les informations de votre page ;</li>
            <li>partager votre boutique et télécharger votre QR Code.</li>
          </ul>
          <p>À bientôt,<br>L'équipe Saly Boutik</p>
        </div>`,
      });
    } catch {
      /* l'email est un plus : l'activation reste valide */
    }

    return { ok: true, email, invited };
  });

export const resetMerchantSpace = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ businessId: z.string().trim().min(1).max(60) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const business = await base44.asServiceRole.entities.Business.get(data.businessId).catch(() => null);
    if (!business) throw Object.assign(new Error("Commerce introuvable"), { status: 404 });

    await base44.asServiceRole.entities.Business.update(business.id, { owner_email: "" });
    await Promise.all([
      base44.asServiceRole.entities.BusinessProduct.updateMany(
        { business_id: business.id },
        { $set: { owner_email: "" } }
      ),
      base44.asServiceRole.entities.BusinessPromotion.updateMany({ business_id: business.id }, { $set: { owner_email: "" } }),
    ]);
    return { ok: true };
  });

export const getPublicSettings = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const base44 = context.getBase44();
  const settings = await loadSettings(base44);
  if (!settings) return null;
  return {
    brand_name: settings.brand_name,
    slogan: settings.slogan,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    email: settings.email,
    address: settings.address,
    instagram: settings.instagram,
    facebook: settings.facebook,
    tiktok: settings.tiktok,
    footer_text: settings.footer_text,
  };
});

// ------------------------------------------------------------- Trafic du site

const SOURCE_LABELS = {
  direct: "Accès direct",
  referrer: "Lien externe",
  qr: "QR Code",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  other: "Autre",
};

export const trackSiteVisit = createServerFn({ method: "POST" })
  .validator(
    z.object({
      sessionKey: z.string().trim().min(6).max(60),
      campaignCode: z.string().trim().max(40).optional(),
      path: z.string().trim().max(120).optional(),
      referrer: z.string().trim().max(200).optional(),
      device: z.enum(["mobile", "desktop"]).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    if (!withinLimit("visit", { limit: 60, windowMs: 60_000 })) return { ok: true, throttled: true };
    const base44 = context.getBase44();
    const existing = rows(await base44.asServiceRole.entities.SiteVisit.filter({ session_key: data.sessionKey }, { limit: 1 }))[0];

    if (existing) {
      if (data.path && data.path !== existing.last_path) {
        await base44.asServiceRole.entities.SiteVisit.update(existing.id, { last_path: data.path });
      }
      return { ok: true };
    }

    const campaign = data.campaignCode
      ? rows(await base44.asServiceRole.entities.CampaignLink.filter({ code: data.campaignCode, is_active: true }, { limit: 1 }))[0]
      : null;

    const visit = {
      session_key: data.sessionKey,
      source: campaign?.channel || (data.referrer ? "referrer" : "direct"),
      campaign_code: campaign?.code || "",
      campaign_label: campaign?.label || "",
      landing_path: data.path || "/",
      last_path: data.path || "/",
      referrer: data.referrer || "",
      reached_order: false,
      converted: false,
    };
    if (data.device) visit.device = data.device;

    await base44.asServiceRole.entities.SiteVisit.create(visit);
    return { ok: true };
  });

export const markSiteVisitStep = createServerFn({ method: "POST" })
  .validator(z.object({ sessionKey: z.string().trim().min(6).max(60), step: z.enum(["order_start"]) }))
  .handler(async ({ data, context }) => {
    if (!withinLimit("visit-step", { limit: 60, windowMs: 60_000 })) return { ok: true, throttled: true };
    const base44 = context.getBase44();
    const visit = rows(await base44.asServiceRole.entities.SiteVisit.filter({ session_key: data.sessionKey }, { limit: 1 }))[0];
    if (!visit) return { ok: false };
    if (!visit.reached_order) {
      await base44.asServiceRole.entities.SiteVisit.update(visit.id, { reached_order: true });
    }
    return { ok: true };
  });

export const getSiteAnalytics = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ from: z.string().trim().min(4).max(40), to: z.string().trim().min(4).max(40) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const fromMs = new Date(data.from).getTime();
    const toMs = new Date(data.to).getTime();

    const visits = rows(await base44.asServiceRole.entities.SiteVisit.list({ sort: "-created_date", limit: 5000 })).filter((v) => {
      const at = new Date(v.created_date).getTime();
      return at >= fromMs && at <= toMs;
    });

    const amountOf = (v) => Number(v.amount) || 0;
    const converted = visits.filter((v) => v.converted === true);
    const reached = visits.filter((v) => v.reached_order === true);
    const abandoned = reached.filter((v) => v.converted !== true);
    const revenue = converted.reduce((sum, v) => sum + amountOf(v), 0);

    const group = (keyOf, labelOf) => {
      const map = new Map();
      visits.forEach((v) => {
        const key = keyOf(v);
        if (!key) return;
        const row = map.get(key) || { key, label: labelOf ? labelOf(v) : key, visits: 0, converted: 0, revenue: 0, abandoned: 0 };
        row.visits += 1;
        if (v.converted === true) {
          row.converted += 1;
          row.revenue += amountOf(v);
        }
        if (v.reached_order === true && v.converted !== true) row.abandoned += 1;
        map.set(key, row);
      });
      return [...map.values()].sort((a, b) => b.visits - a.visits);
    };

    const bySource = group((v) => v.source || "direct").map((r) => ({ ...r, label: SOURCE_LABELS[r.key] || r.key }));
    const byCampaign = group(
      (v) => v.campaign_code || "",
      (v) => v.campaign_label || v.campaign_code
    );

    const counts = new Map();
    visits.forEach((v) => {
      const key = String(v.created_date).slice(0, 10);
      const row = counts.get(key) || { visits: 0, converted: 0 };
      row.visits += 1;
      if (v.converted === true) row.converted += 1;
      counts.set(key, row);
    });

    const byDay = [];
    const cursor = new Date(data.from);
    cursor.setHours(0, 0, 0, 0);
    const end = new Date(data.to);
    for (let i = 0; i < 400 && cursor <= end; i += 1) {
      const key = cursor.toISOString().slice(0, 10);
      const row = counts.get(key) || { visits: 0, converted: 0 };
      byDay.push({
        key,
        label: `${String(cursor.getDate()).padStart(2, "0")}/${String(cursor.getMonth() + 1).padStart(2, "0")}`,
        visits: row.visits,
        converted: row.converted,
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    return {
      totals: {
        visits: visits.length,
        converted: converted.length,
        reached: reached.length,
        abandoned: abandoned.length,
        revenue,
        conversionRate: visits.length ? Math.round((converted.length / visits.length) * 100) : 0,
        abandonmentRate: reached.length ? Math.round((abandoned.length / reached.length) * 100) : 0,
      },
      bySource,
      byCampaign,
      byDay,
      recent: visits.slice(0, 25).map((v) => ({
        id: v.id,
        at: v.created_date,
        source: SOURCE_LABELS[v.source] || v.source || "Accès direct",
        campaign: v.campaign_label || "",
        path: v.landing_path || "/",
        converted: v.converted === true,
        reached: v.reached_order === true,
        amount: amountOf(v),
      })),
    };
  });

// ------------------------------------------- Produits du commerçant (lien privé)

const MERCHANT_PRODUCT_FIELDS = [
  "name", "description", "image", "images", "price", "old_price", "category", "content_type", "price_unit", "price_from", "on_quote",
  "location", "details", "duration", "conditions", "deposit", "stock_status", "is_new", "is_promotion", "is_featured", "is_hidden",
  "is_available", "sort_order", "variants_enabled", "variant_options", "variant_combinations", "customization",
];

const MERCHANT_PROMO_FIELDS = ["title", "description", "image", "price", "promo_price", "discount", "starts_on", "ends_on", "is_active", "product_id"];

async function businessByToken(base44, businessId, token) {
  if (!token || !businessId) return null;
  const business = await base44.asServiceRole.entities.Business.get(businessId).catch(() => null);
  if (!business || !business.analytics_token || business.analytics_token !== token) return null;
  return business;
}

// Commerçant connecté avec son compte Saly Boutik : le propriétaire est
// toujours déduit de la session, jamais d'un identifiant envoyé par le client.
async function signedInBusiness(base44, businessId) {
  const me = await base44.auth.me().catch(() => null);
  if (!me?.email) return null;
  const business = rows(await base44.asServiceRole.entities.Business.filter({ owner_email: me.email }, { sort: "-created_date", limit: 1 }))[0];
  if (!business) return null;
  if (businessId && business.id !== businessId) return null;
  return business;
}

// Un commerce peut être authentifié de trois façons : lien d'accès historique
// (jeton dans l'URL), session commerçant (cookie HttpOnly), ou compte connecté
// propriétaire du commerce. Dans tous les cas la vérification est serveur et
// reste limitée à ce commerce.
async function resolveMerchantBusiness(base44, businessId, token) {
  if (token) return businessByToken(base44, businessId, token);
  const session = await merchantSessionBusiness(base44);
  if (session) {
    if (businessId && session.id !== businessId) return null;
    return session;
  }
  return signedInBusiness(base44, businessId);
}

async function planOfBusiness(base44, business) {
  // Forfait centralisé : mêmes limites que la vitrine publique et l'espace
  // commerçant. Tant que le paiement n'est pas confirmé, seules les limites
  // de base s'appliquent.
  return planForBusiness(base44, business);
}

function cleanFields(source, allowed) {
  const clean = {};
  allowed.forEach((key) => {
    if (source?.[key] !== undefined) clean[key] = source[key];
  });
  return clean;
}

// Une photo enregistrée doit être une adresse publique absolue : un aperçu
// local (blob:) ou un chemin du navigateur ne survivrait pas au rechargement.
function publicPhoto(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  return /^https?:\/\/[^\s]+$/i.test(raw) ? raw : "";
}

export const getMerchantCatalog = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60).optional(),
      token: z.string().trim().min(8).max(80).nullish(),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await resolveMerchantBusiness(base44, data.businessId, data.token);
    if (!business) return null;

    const [productsPage, promosPage, plan] = await Promise.all([
      base44.asServiceRole.entities.BusinessProduct.filter({ business_id: business.id }, { sort: "sort_order", limit: 300 }),
      base44.asServiceRole.entities.BusinessPromotion.filter({ business_id: business.id }, { sort: "-created_date", limit: 100 }),
      planOfBusiness(base44, business),
    ]);

    return {
      business: {
        id: business.id,
        name: business.name,
        slug: business.slug,
        categories: business.categories || [],
        activity_category: business.activity_category || "",
        item_type: business.item_type || "",
        section_label: business.section_label || "",
        cta_label: business.cta_label || "",
        display_mode: business.display_mode || "",
        currency: currencyCode(business.currency),
        activity: activityFor(business),
      },
      products: rows(productsPage).map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description || "",
        image: p.image || "",
        price: p.price ?? null,
        old_price: p.old_price ?? null,
        category: p.category || "",
        stock_status: p.stock_status || "in_stock",
        is_new: p.is_new === true,
        is_promotion: p.is_promotion === true,
        is_featured: p.is_featured === true,
        is_hidden: p.is_hidden === true,
        is_available: p.is_available !== false,
        sort_order: p.sort_order ?? 0,
        content_type: p.content_type || "product",
        price_unit: p.price_unit || "unit",
        price_from: p.price_from === true,
        on_quote: p.on_quote === true,
        location: p.location || "",
        details: p.details || [],
        duration: p.duration || "",
        conditions: p.conditions || "",
        deposit: p.deposit ?? null,
        images: p.images || [],
        variants_enabled: p.variants_enabled === true,
        variant_options: p.variant_options || [],
        variant_combinations: p.variant_combinations || [],
        customization: p.customization || null,
      })),
      promotions: rows(promosPage).map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description || "",
        image: p.image || "",
        price: p.price ?? null,
        promo_price: p.promo_price ?? null,
        discount: p.discount ?? null,
        starts_on: p.starts_on || "",
        ends_on: p.ends_on || "",
        is_active: p.is_active !== false,
        product_id: p.product_id || "",
      })),
      plan,
    };
  });

export const saveMerchantProduct = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60).optional(),
      token: z.string().trim().min(8).max(80).nullish(),
      id: z.string().trim().max(60).optional(),
      product: z.record(z.string(), z.any()),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await resolveMerchantBusiness(base44, data.businessId, data.token);
    if (!business) throw Object.assign(new Error("Lien d'accès invalide ou expiré."), { status: 403 });

    const clean = cleanFields(data.product, MERCHANT_PRODUCT_FIELDS);
    if (typeof clean.name === "string") clean.name = clean.name.trim().slice(0, 80);
    if (typeof clean.description === "string") clean.description = clean.description.slice(0, 600);
    if (typeof clean.category === "string") clean.category = clean.category.trim().slice(0, 40);
    ["price", "old_price", "deposit"].forEach((key) => {
      if (clean[key] === "" || clean[key] === undefined) return;
      const parsed = Number(clean[key]);
      clean[key] = Number.isFinite(parsed) ? parsed : null;
    });

    // Type de contenu et galerie vérifiés côté serveur, pas seulement dans l'interface.
    const plan = await planOfBusiness(base44, business);
    const type = clean.content_type || activityFor(business).item_type || "product";
    if (!allowsContentType(plan, type)) {
      throw Object.assign(new Error("Ce type de contenu n'est pas inclus dans votre forfait. Passez au forfait supérieur pour l'activer."), {
        status: 403,
      });
    }
    clean.content_type = type;

    // Variantes : options nettoyées et combinaisons régénérées. Les exceptions
    // déjà saisies (prix, statut, stock) sont conservées par clé.
    if ("variant_options" in clean || "variants_enabled" in clean) {
      const options = normalizeOptions(clean.variant_options);
      clean.variant_options = options;
      clean.variants_enabled = clean.variants_enabled === true && options.length > 0;
      clean.variant_combinations = clean.variants_enabled ? syncCombinations(options, clean.variant_combinations) : [];
      if (clean.customization) {
        clean.customization = {
          enabled: clean.customization?.enabled === true,
          label: String(clean.customization?.label || "Personnalisation").slice(0, 60),
          required: clean.customization?.required === true,
        };
      }
    }

    // Photos : seules des adresses publiques complètes sont enregistrées
    // (jamais un aperçu local du navigateur), sans doublon.
    if ("image" in clean) clean.image = publicPhoto(clean.image);
    if (Array.isArray(clean.images)) clean.images = clean.images.map(publicPhoto).filter(Boolean);

    // Photos par contenu : la limite du forfait est bloquante, pas rognée.
    if (Array.isArray(clean.images)) {
      const photos = [...new Set(clean.images)];
      const limit = galleryLimit(plan);
      if (limit > 0 && photos.length > limit) {
        throw Object.assign(new Error(`Votre forfait autorise ${limit} photos par contenu.`), { status: 400 });
      }
      clean.images = photos;
    }

    // Badges promotion réservés aux forfaits qui les incluent.
    if (!allowsPromoBadges(plan)) {
      clean.is_promotion = false;
    }

    const maxCat = Number(plan.max_categories) || 0;
    if (maxCat <= 0) {
      // Ce forfait n'inclut pas les catégories.
      if ("category" in clean) clean.category = "";
    } else if (clean.category) {
      const current = Array.isArray(business.categories) ? business.categories : [];
      if (!current.includes(clean.category) && current.length < maxCat) {
        business.categories = [...current, clean.category];
        // La catégorie rejoint aussi la liste gérée (image, visibilité, ordre).
        const items = Array.isArray(business.category_items) ? business.category_items : [];
        const category_items = items.some((c) => c?.name === clean.category)
          ? items
          : [...items, { name: clean.category, image: "", active: true, order: items.length }];
        await base44.asServiceRole.entities.Business.update(business.id, { categories: business.categories, category_items });
      }
    }

    if (data.id) {
      const product = await base44.asServiceRole.entities.BusinessProduct.get(data.id).catch(() => null);
      if (!product || product.business_id !== business.id) {
        throw Object.assign(new Error("Produit introuvable."), { status: 404 });
      }
      if (!clean.name && "name" in clean) delete clean.name;
      await base44.asServiceRole.entities.BusinessProduct.update(product.id, clean);
      return { ok: true, id: product.id };
    }

    if (!clean.name) throw Object.assign(new Error("Le nom est obligatoire."), { status: 400 });

    const existing = rows(await base44.asServiceRole.entities.BusinessProduct.filter({ business_id: business.id }, { limit: 500 }));
    if (plan.max_products > 0 && existing.length >= plan.max_products) {
      throw Object.assign(new Error(`Limite de votre forfait atteinte (${plan.max_products} produits).`), { status: 400 });
    }

    const created = await base44.asServiceRole.entities.BusinessProduct.create({
      ...clean,
      business_id: business.id,
      owner_email: business.owner_email || "",
      sort_order: clean.sort_order ?? existing.length,
    });
    return { ok: true, id: created.id };
  });

export const deleteMerchantProduct = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60).optional(),
      token: z.string().trim().min(8).max(80).nullish(),
      id: z.string().trim().min(1).max(60),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await resolveMerchantBusiness(base44, data.businessId, data.token);
    if (!business) throw Object.assign(new Error("Lien d'accès invalide ou expiré."), { status: 403 });

    const product = await base44.asServiceRole.entities.BusinessProduct.get(data.id).catch(() => null);
    if (!product || product.business_id !== business.id) {
      throw Object.assign(new Error("Produit introuvable."), { status: 404 });
    }
    await base44.asServiceRole.entities.BusinessProduct.delete(product.id);
    return { ok: true };
  });

export const saveMerchantPromotion = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60).optional(),
      token: z.string().trim().min(8).max(80).nullish(),
      id: z.string().trim().max(60).optional(),
      promotion: z.record(z.string(), z.any()),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await resolveMerchantBusiness(base44, data.businessId, data.token);
    if (!business) throw Object.assign(new Error("Lien d'accès invalide ou expiré."), { status: 403 });

    const clean = cleanFields(data.promotion, MERCHANT_PROMO_FIELDS);
    if (typeof clean.title === "string") clean.title = clean.title.trim().slice(0, 80);
    if (typeof clean.description === "string") clean.description = clean.description.slice(0, 400);

    if (data.id) {
      const promotion = await base44.asServiceRole.entities.BusinessPromotion.get(data.id).catch(() => null);
      if (!promotion || promotion.business_id !== business.id) {
        throw Object.assign(new Error("Promotion introuvable."), { status: 404 });
      }
      if (!clean.title && "title" in clean) delete clean.title;
      await base44.asServiceRole.entities.BusinessPromotion.update(promotion.id, clean);
      return { ok: true, id: promotion.id };
    }

    if (!clean.title) throw Object.assign(new Error("Le titre de la promotion est obligatoire."), { status: 400 });

    const plan = await planOfBusiness(base44, business);
    if (Number(plan.max_promotions) <= 0) {
      throw Object.assign(new Error("Les promotions ne sont pas incluses dans votre forfait. Passez à un forfait supérieur pour les activer."), {
        status: 403,
      });
    }
    const existing = rows(await base44.asServiceRole.entities.BusinessPromotion.filter({ business_id: business.id }, { limit: 200 }));
    if (plan.max_promotions > 0 && existing.length >= plan.max_promotions) {
      throw Object.assign(new Error(`Limite de votre forfait atteinte (${plan.max_promotions} promotions).`), { status: 400 });
    }

    const created = await base44.asServiceRole.entities.BusinessPromotion.create({
      ...clean,
      business_id: business.id,
      owner_email: business.owner_email || "",
      is_active: clean.is_active !== false,
    });
    return { ok: true, id: created.id };
  });

export const deleteMerchantPromotion = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60).optional(),
      token: z.string().trim().min(8).max(80).nullish(),
      id: z.string().trim().min(1).max(60),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await resolveMerchantBusiness(base44, data.businessId, data.token);
    if (!business) throw Object.assign(new Error("Lien d'accès invalide ou expiré."), { status: 403 });

    const promotion = await base44.asServiceRole.entities.BusinessPromotion.get(data.id).catch(() => null);
    if (!promotion || promotion.business_id !== business.id) {
      throw Object.assign(new Error("Promotion introuvable."), { status: 404 });
    }
    await base44.asServiceRole.entities.BusinessPromotion.delete(promotion.id);
    return { ok: true };
  });

// Envoi d'une photo déjà compressée par le navigateur. L'envoi passe par le
// serveur, après vérification du lien ou de la session.
// Ticket d'envoi direct vers Cloudinary (images lourdes, tous formats) pour un
// commerçant connecté ou muni de son lien d'accès.
export const getMerchantUploadTicket = createServerFn({ method: "POST" })
  .validator(z.object({ businessId: z.string().trim().max(60).optional(), token: z.string().trim().max(80).nullish() }))
  .handler(async ({ data, context }) => {
    rateLimit("upload-ticket", { limit: 60, windowMs: 60_000 });
    const base44 = context.getBase44();
    const business = await resolveMerchantBusiness(base44, data.businessId, data.token);
    if (!business) throw Object.assign(new Error("Lien d'accès invalide ou expiré."), { status: 403 });
    const config = await cloudinaryConfig(base44).catch(() => null);
    if (!config?.enabled) return { provider: "supabase" };
    return uploadTicket(config, { folder: monthFolder(`boutiques/${business.id}`) });
  });

export const uploadMerchantPhoto = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().max(60).optional(),
      token: z.string().trim().max(80).nullish(),
      filename: z.string().trim().max(80).optional(),
      dataUrl: z.string().min(64).max(12000000),
    })
  )
  .handler(async ({ data, context }) => {
    rateLimit("upload", { limit: 40, windowMs: 60_000 });
    const base44 = context.getBase44();
    const business = await resolveMerchantBusiness(base44, data.businessId, data.token);
    if (!business) throw Object.assign(new Error("Lien d'accès invalide ou expiré."), { status: 403 });

    // Toute image est acceptée (Cloudinary convertit à l'affichage).
    const match = /^data:(image\/[a-z0-9.+-]+|application\/octet-stream);base64,([A-Za-z0-9+/=]+)$/i.exec(data.dataUrl);
    if (!match) throw Object.assign(new Error("Format d'image non pris en charge."), { status: 400 });

    const bytes = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
    if (bytes.length > 25 * 1024 * 1024) {
      throw Object.assign(new Error("Image trop lourde (25 Mo maximum)."), { status: 400 });
    }

    const mime = match[1].toLowerCase();
    const ext =
      { "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/heic": "heic", "image/heif": "heif", "image/avif": "avif", "image/svg+xml": "svg", "image/bmp": "bmp", "image/tiff": "tiff", "image/x-icon": "ico", "image/vnd.microsoft.icon": "ico" }[mime] ||
      ((data.filename || "").match(/\.([a-z0-9]{2,5})$/i)?.[1] || "jpg").toLowerCase();
    const name = `${(data.filename || "photo").replace(/\.[^.]+$/, "").replace(/[^a-z0-9-]/gi, "").slice(0, 40) || "photo"}.${ext}`;
    const file = new File([bytes], name, { type: mime === "application/octet-stream" ? "image/" + ext : mime });
    let file_url = "";
    try {
      file_url = await storeFile(base44, file, { folder: monthFolder(`boutiques/${business.id}`) });
    } catch (error) {
      if (error?.status === 402 || /limit of integrations/i.test(String(error?.message || ""))) {
        throw Object.assign(new Error("Le stockage des photos est momentanément indisponible. Réessayez plus tard ou contactez Saly Boutik."), {
          status: 503,
        });
      }
      throw error;
    }
    if (!file_url) throw Object.assign(new Error("La photo n'a pas pu être stockée."), { status: 502 });
    return { url: file_url };
  });

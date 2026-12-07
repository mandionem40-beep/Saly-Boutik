import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { merchantSessionBusiness, requestOrigin, rows } from "@/lib/merchant-token.server";
import { isStoryLive, storyExpiry } from "@/lib/plan-limits";
import { planFromOrder } from "@/lib/plan-limits.server";

// Espace commerçant ouvert par lien personnel : chaque appel revérifie la
// session côté serveur et ne renvoie que les données du commerce concerné.

// Le commerce vient soit du lien d'accès historique (cookie de session), soit
// du compte Saly Boutik connecté propriétaire de la boutique.
async function signedInBusiness(base44) {
  const me = await base44.auth.me().catch(() => null);
  if (!me?.email) return null;
  return (
    rows(
      await base44.asServiceRole.entities.Business.filter(
        { owner_email: me.email },
        { sort: "-created_date", limit: 1 }
      )
    )[0] || null
  );
}

async function currentBusiness(base44) {
  return (await merchantSessionBusiness(base44)) || (await signedInBusiness(base44));
}

async function sessionBusiness(base44) {
  const business = await currentBusiness(base44);
  if (!business) throw Object.assign(new Error("Session expirée ou lien révoqué"), { status: 401 });
  return business;
}

async function planOf(base44, business) {
  const order =
    rows(
      await base44.asServiceRole.entities.Order.filter(
        { business_id: business.id },
        { sort: "-created_date", limit: 1 }
      )
    )[0] || null;
  const offer = order?.offer_id
    ? await base44.asServiceRole.entities.Offer.get(order.offer_id).catch(() => null)
    : null;
  // Forfait non payé : limites de base uniquement (cf. planFromOrder).
  return planFromOrder(business, order, offer);
}

export const getMerchantSessionSpace = createServerFn({ method: "POST" }).handler(async ({ context }) => {
  const base44 = context.getBase44();
  const business = await currentBusiness(base44);
  if (!business) return null;

  const [productsPage, promosPage, plan] = await Promise.all([
    base44.asServiceRole.entities.BusinessProduct.filter(
      { business_id: business.id },
      { sort: "sort_order", limit: 300 }
    ),
    base44.asServiceRole.entities.BusinessPromotion.filter(
      { business_id: business.id },
      { sort: "-created_date", limit: 100 }
    ),
    planOf(base44, business),
  ]);

  return {
    business,
    products: rows(productsPage),
    promotions: rows(promosPage),
    plan,
    origin: requestOrigin(),
  };
});

const INFO_FIELDS = [
  "name",
  "tagline",
  "description",
  "phone",
  "whatsapp",
  "email",
  "city",
  "address",
  "instagram",
  "facebook",
  "tiktok",
];

export const saveMerchantSessionInfo = createServerFn({ method: "POST" })
  .validator(z.object({ patch: z.record(z.string(), z.any()) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await sessionBusiness(base44);

    const clean = {};
    INFO_FIELDS.forEach((key) => {
      if (data.patch[key] !== undefined) clean[key] = String(data.patch[key] ?? "").slice(0, 600);
    });
    if (typeof clean.name === "string") {
      clean.name = clean.name.trim().slice(0, 80);
      if (!clean.name) delete clean.name;
    }
    if (!Object.keys(clean).length) return { ok: true };

    await base44.asServiceRole.entities.Business.update(business.id, clean);
    return { ok: true };
  });

// ------------------------------------------------------------------ Stories

async function allStories(base44, businessId) {
  return rows(
    await base44.asServiceRole.entities.BusinessStory.filter(
      { business_id: businessId },
      { sort: "sort_order", limit: 200 }
    )
  );
}

// Expiration persistée côté serveur (aucun timer navigateur), idempotente.
async function expireStories(base44, businessId) {
  const list = rows(
    await base44.asServiceRole.entities.BusinessStory.filter(
      { business_id: businessId, status: "ACTIVE" },
      { limit: 200 }
    )
  );
  const now = Date.now();
  const expired = list.filter((s) => s.expires_at && new Date(s.expires_at).getTime() <= now);
  if (expired.length) {
    await base44.asServiceRole.entities.BusinessStory.bulkUpdate(
      expired.map((s) => ({ id: s.id, status: "EXPIRED" }))
    );
  }
}

function storiesSectionActive(business) {
  const sections = Array.isArray(business?.sections) ? business.sections : [];
  const entry = sections.find((s) => s.key === "stories");
  return entry ? entry.active !== false : true;
}

async function ownedStory(base44, business, id) {
  const story = await base44.asServiceRole.entities.BusinessStory.get(id).catch(() => null);
  if (!story || story.business_id !== business.id) {
    throw Object.assign(new Error("Story introuvable."), { status: 404 });
  }
  return story;
}

function checkQuota(plan, activeCount) {
  if (plan.max_stories <= 0) {
    throw Object.assign(new Error("Les Stories ne sont pas incluses dans votre forfait actuel."), { status: 403 });
  }
  if (activeCount >= plan.max_stories) {
    throw Object.assign(
      new Error(`Limite de votre forfait atteinte : ${plan.max_stories} Stories actives maximum.`),
      { status: 400 }
    );
  }
}

export const getMerchantStories = createServerFn({ method: "POST" }).handler(async ({ context }) => {
  const base44 = context.getBase44();
  const business = await currentBusiness(base44);
  if (!business) return null;

  await expireStories(base44, business.id);
  const [plan, stories] = await Promise.all([planOf(base44, business), allStories(base44, business.id)]);

  return {
    business: { id: business.id, name: business.name, slug: business.slug },
    plan,
    stories,
    storiesEnabled: storiesSectionActive(business),
    activeCount: stories.filter((s) => isStoryLive(s)).length,
  };
});

export const saveMerchantStory = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().trim().max(60).optional(),
      story: z.record(z.string(), z.any()),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await sessionBusiness(base44);
    const plan = await planOf(base44, business);
    if (plan.max_stories <= 0) {
      throw Object.assign(new Error("Les Stories ne sont pas incluses dans votre forfait actuel."), { status: 403 });
    }

    const input = data.story || {};
    const existing = data.id ? await ownedStory(base44, business, data.id) : null;

    const type = String(input.type || existing?.type || "FLASH").toUpperCase();
    if (!plan.story_types.includes(type)) {
      throw Object.assign(new Error("Ce type de Story n'est pas autorisé par votre forfait."), { status: 403 });
    }
    if (type === "FLASH" && !plan.allow_flash_promotions) {
      throw Object.assign(new Error("Les promotions Flash ne sont pas incluses dans votre forfait."), { status: 403 });
    }

    const title = String(input.title ?? existing?.title ?? "").trim().slice(0, 80);
    if (title.length < 2) throw Object.assign(new Error("Le titre de la Story est obligatoire."), { status: 400 });

    const mediaType = String(input.media_type || existing?.media_type || "image") === "video" ? "video" : "image";
    if (mediaType === "video" && !plan.allow_videos) {
      throw Object.assign(new Error("Les vidéos ne sont pas incluses dans votre forfait."), { status: 403 });
    }

    const image = String(input.image ?? existing?.image ?? "").trim().slice(0, 600);
    const videoUrl = String(input.video_url ?? existing?.video_url ?? "").trim().slice(0, 600);
    const isUrl = (value) => !value || /^(https?:\/\/|\/)/i.test(value);
    if (!isUrl(image) || !isUrl(videoUrl)) {
      throw Object.assign(new Error("Lien de média invalide."), { status: 400 });
    }
    if (!image && !videoUrl) {
      throw Object.assign(new Error("Ajoutez une image ou une vidéo à la Story."), { status: 400 });
    }

    const sizeMb = Number(input.media_size_mb ?? existing?.media_size_mb ?? 0) || 0;
    const duration = Number(input.media_duration ?? existing?.media_duration ?? 0) || 0;
    const sizeLimit = mediaType === "video" ? plan.max_story_video_mb : plan.max_image_mb;
    if (sizeLimit > 0 && sizeMb > sizeLimit) {
      throw Object.assign(new Error(`Fichier trop volumineux : ${sizeLimit} Mo maximum pour votre forfait.`), { status: 400 });
    }
    if (mediaType === "video" && plan.max_video_seconds > 0 && duration > plan.max_video_seconds) {
      throw Object.assign(
        new Error(`Vidéo trop longue : ${plan.max_video_seconds} secondes maximum pour votre forfait.`),
        { status: 400 }
      );
    }

    const durationKey = String(input.duration_key ?? existing?.duration_key ?? "24h");
    const { expires_at } = storyExpiry(plan, durationKey, input.ends_at || "");

    const productId = String(input.product_id ?? existing?.product_id ?? "").trim().slice(0, 60);
    if (productId) {
      const product = await base44.asServiceRole.entities.BusinessProduct.get(productId).catch(() => null);
      if (!product || product.business_id !== business.id) {
        throw Object.assign(new Error("Produit lié introuvable."), { status: 400 });
      }
    }

    const requestedStatus = String(input.status || existing?.status || "ACTIVE").toUpperCase();
    const status = ["ACTIVE", "DRAFT", "DISABLED"].includes(requestedStatus) ? requestedStatus : "ACTIVE";

    const stories = await allStories(base44, business.id);
    const activeCount = stories.filter((s) => isStoryLive(s)).length;
    const willBeLive = status === "ACTIVE" && (!expires_at || new Date(expires_at).getTime() > Date.now());
    if (willBeLive && !(existing && isStoryLive(existing))) checkQuota(plan, activeCount);

    const price = Number(input.price ?? existing?.price ?? 0) || 0;
    const promoPrice = Number(input.promo_price ?? existing?.promo_price ?? 0) || 0;
    const discount =
      price > 0 && promoPrice > 0 && promoPrice < price ? Math.round(((price - promoPrice) / price) * 100) : 0;

    const payload = {
      business_id: business.id,
      owner_email: business.owner_email || "",
      type,
      status,
      title,
      description: String(input.description ?? existing?.description ?? "").slice(0, 300),
      media_type: mediaType,
      image,
      video_url: videoUrl,
      media_size_mb: sizeMb,
      media_duration: duration,
      product_id: productId,
      price,
      promo_price: promoPrice,
      discount,
      cta_label: String(input.cta_label ?? existing?.cta_label ?? "").slice(0, 40),
      cta_url: String(input.cta_url ?? existing?.cta_url ?? "").slice(0, 600),
      duration_key: durationKey,
      expires_at,
      sort_order: Number(input.sort_order ?? existing?.sort_order ?? 0) || 0,
    };

    if (existing) {
      await base44.asServiceRole.entities.BusinessStory.update(existing.id, payload);
      return { ok: true, id: existing.id };
    }

    const created = await base44.asServiceRole.entities.BusinessStory.create({
      ...payload,
      views: 0,
      clicks: 0,
      starts_at: new Date().toISOString(),
    });
    return { ok: true, id: created.id };
  });

export const setMerchantStoryStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().trim().min(1).max(60),
      status: z.enum(["ACTIVE", "DISABLED", "ARCHIVED"]),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await sessionBusiness(base44);
    const story = await ownedStory(base44, business, data.id);

    if (data.status === "ACTIVE") {
      const plan = await planOf(base44, business);
      if (story.expires_at && new Date(story.expires_at).getTime() <= Date.now()) {
        throw Object.assign(new Error("Cette Story est expirée : modifiez sa durée pour la réactiver."), { status: 400 });
      }
      if (!isStoryLive(story)) {
        const stories = await allStories(base44, business.id);
        checkQuota(plan, stories.filter((s) => isStoryLive(s)).length);
      }
    }

    await base44.asServiceRole.entities.BusinessStory.update(story.id, { status: data.status });
    return { ok: true };
  });

export const deleteMerchantStory = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().trim().min(1).max(60) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await sessionBusiness(base44);
    const story = await ownedStory(base44, business, data.id);
    await base44.asServiceRole.entities.BusinessStory.delete(story.id);
    return { ok: true };
  });

// Active ou coupe la section Stories de la vitrine, sans supprimer les Stories.
export const setMerchantStoriesEnabled = createServerFn({ method: "POST" })
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await sessionBusiness(base44);

    const sections = Array.isArray(business.sections) ? [...business.sections] : [];
    const index = sections.findIndex((s) => s.key === "stories");
    if (index >= 0) {
      sections[index] = { ...sections[index], active: data.enabled };
    } else {
      sections.push({
        key: "stories",
        label: "Stories / Flash",
        title: "Stories & offres flash",
        active: data.enabled,
        order: 1,
      });
    }

    await base44.asServiceRole.entities.Business.update(business.id, { sections });
    return { ok: true, enabled: data.enabled };
  });

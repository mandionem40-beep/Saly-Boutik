import { accountIsVip } from "@/lib/vip-fns";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { planForBusiness } from "@/lib/plan-limits.server";
import { isValidPhone } from "@/lib/format";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

// Champs que l'assistant de création peut écrire sur le commerce.
const BUSINESS_FIELDS = [
  "name",
  "tagline",
  "description",
  "category",
  "activity_category",
  "city",
  "logo",
  "cover_image",
  "phone",
  "whatsapp",
  "email",
  "address",
  "maps_url",
  "instagram",
  "facebook",
  "tiktok",
  "snapchat",
  "youtube",
  "linkedin",
  "telegram",
  "messenger",
  "pinterest",
  "x_account",
  "primary_color",
  "secondary_color",
  "accent_color",
  "background_color",
  "text_color",
  "button_color",
  "theme_preset",
];

const ITEM_FIELDS = [
  "name",
  "description",
  "image",
  "price",
  "price_unit",
  "on_quote",
  "category",
  "content_type",
  "is_new",
  "is_promotion",
];

function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

// Un commerce par compte : le propriétaire vient toujours de la session, jamais du client.
async function myBusiness(base44, email) {
  if (!email) return null;
  const page = await base44.asServiceRole.entities.Business.filter(
    { owner_email: email },
    { sort: "-created_date", limit: 1 }
  );
  return rows(page)[0] || null;
}

async function uniqueSlug(base44, name, currentId) {
  const root = slugify(name) || "vitrine";
  let candidate = root;
  for (let i = 0; i < 6; i += 1) {
    const found = rows(await base44.asServiceRole.entities.Business.filter({ slug: candidate }, { limit: 1 }))[0];
    if (!found || found.id === currentId) return candidate;
    candidate = `${root}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${root}-${Date.now().toString(36).slice(-4)}`;
}

async function readStep(base44, businessId) {
  const draft = rows(
    await base44.asServiceRole.entities.BusinessPageDraft.filter({ business_id: businessId }, { limit: 1 })
  )[0];
  if (!draft?.data) return 2;
  try {
    const parsed = JSON.parse(draft.data);
    const step = Number(parsed?.onboarding_step);
    return Number.isFinite(step) ? Math.min(8, Math.max(2, step)) : 2;
  } catch {
    return 2;
  }
}

async function writeStep(base44, businessId, step, email) {
  const draft = rows(
    await base44.asServiceRole.entities.BusinessPageDraft.filter({ business_id: businessId }, { limit: 1 })
  )[0];
  const data = JSON.stringify({ onboarding_step: step });
  if (draft) {
    await base44.asServiceRole.entities.BusinessPageDraft.update(draft.id, { data, updated_by: email });
  } else {
    await base44.asServiceRole.entities.BusinessPageDraft.create({ business_id: businessId, data, updated_by: email });
  }
}

// État de l'assistant pour le commerçant connecté (reprise à la dernière étape).
export const getOnboarding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const email = context.user.email;

    const [business, offersPage] = await Promise.all([
      myBusiness(base44, email),
      base44.asServiceRole.entities.Offer.filter({ is_active: true }, { sort: "sort_order", limit: 20 }),
    ]);

    const offers = rows(offersPage)
      .filter((offer) => offer.is_active !== false)
      .map((offer) => ({
        id: offer.id,
        name: offer.name,
        slug: offer.slug,
        price: offer.price,
        monthly_price: offer.monthly_price ?? 1500,
        description: offer.description,
        features: offer.features || [],
        is_featured: offer.is_featured === true,
        max_products: offer.max_products ?? 0,
      }));

    if (!business) return { business: null, step: 2, products: [], offers };

    const [productsPage, step] = await Promise.all([
      base44.asServiceRole.entities.BusinessProduct.filter(
        { business_id: business.id },
        { sort: "sort_order", limit: 100 }
      ),
      readStep(base44, business.id),
    ]);

    return { business, step, products: rows(productsPage), offers };
  });

// Enregistrement d'une étape : crée le commerce à la première sauvegarde.
export const saveOnboarding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      step: z.number().int().min(2).max(8),
      patch: z.record(z.string(), z.any()),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const email = context.user.email;

    const clean = {};
    BUSINESS_FIELDS.forEach((key) => {
      if (data.patch?.[key] !== undefined) clean[key] = data.patch[key];
    });
    if (typeof clean.name === "string") clean.name = clean.name.trim().slice(0, 80);
    if (typeof clean.description === "string") clean.description = clean.description.slice(0, 600);
    if (typeof clean.tagline === "string") clean.tagline = clean.tagline.slice(0, 120);

    let business = await myBusiness(base44, email);

    if (!business) {
      if (!clean.name || clean.name.length < 2) {
        throw Object.assign(new Error("Le nom du commerce est obligatoire."), { status: 400 });
      }
      const slug = await uniqueSlug(base44, clean.name);
      // Compte privilégié : la nouvelle boutique hérite de l'accès offert.
      const vip = await accountIsVip(base44, email);
      business = await base44.asServiceRole.entities.Business.create({
        ...clean,
        ...(vip ? { vip_access: true, vip_since: new Date().toISOString() } : {}),
        name: clean.name,
        slug,
        owner_email: email,
        email: clean.email || email,
        activity_category: clean.activity_category || "commerce",
        primary_color: clean.primary_color || "#E5242A",
        button_color: clean.button_color || "#E5242A",
        status: "DRAFT",
        page_status: "DRAFT",
      });
    } else if (Object.keys(clean).length) {
      await base44.asServiceRole.entities.Business.update(business.id, clean);
      business = { ...business, ...clean };
    }

    if (data.step >= 6 && !isValidPhone(business.whatsapp) && !isValidPhone(business.phone)) {
      throw Object.assign(new Error("Indique ton numéro WhatsApp (au moins 8 chiffres) pour continuer."), { status: 400 });
    }

    await writeStep(base44, business.id, data.step, email);
    return { ok: true, business };
  });

export const saveOnboardingItem = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().trim().max(60).optional(), item: z.record(z.string(), z.any()) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const email = context.user.email;
    const business = await myBusiness(base44, email);
    if (!business) {
      throw Object.assign(new Error("Crée d'abord ton commerce à l'étape 2."), { status: 400 });
    }

    const clean = {};
    ITEM_FIELDS.forEach((key) => {
      if (data.item?.[key] !== undefined) clean[key] = data.item[key];
    });
    if (typeof clean.name === "string") clean.name = clean.name.trim().slice(0, 80);
    if (typeof clean.description === "string") clean.description = clean.description.slice(0, 400);
    if (typeof clean.category === "string") clean.category = clean.category.trim().slice(0, 40);
    if (clean.price === "" || clean.price === undefined) delete clean.price;
    if (clean.price !== undefined) {
      const parsed = Number(clean.price);
      clean.price = Number.isFinite(parsed) ? parsed : null;
    }
    if (clean.on_quote === true) clean.price = null;

    if (data.id) {
      const product = await base44.asServiceRole.entities.BusinessProduct.get(data.id).catch(() => null);
      if (!product || product.business_id !== business.id) {
        throw Object.assign(new Error("Contenu introuvable."), { status: 404 });
      }
      const updated = await base44.asServiceRole.entities.BusinessProduct.update(product.id, clean);
      return { ok: true, item: updated };
    }

    if (!clean.name) throw Object.assign(new Error("Le nom est obligatoire."), { status: 400 });

    const [existing, plan] = await Promise.all([
      base44.asServiceRole.entities.BusinessProduct
        .filter({ business_id: business.id }, { limit: 200 })
        .then(rows),
      planForBusiness(base44, business),
    ]);
    if (plan.max_products > 0 && existing.length >= plan.max_products) {
      throw Object.assign(
        new Error(`Limite de ton forfait atteinte (${plan.max_products} produits). Tu pourras en ajouter plus avec un forfait supérieur.`),
        { status: 400 }
      );
    }
    if (!clean.category && "category" in clean) delete clean.category;
    if (clean.category && Number(plan.max_categories) <= 0) clean.category = "";

    const created = await base44.asServiceRole.entities.BusinessProduct.create({
      ...clean,
      business_id: business.id,
      owner_email: email,
      content_type: clean.content_type || "product",
      sort_order: existing.length,
    });

    if (clean.category) {
      const categories = Array.isArray(business.categories) ? business.categories : [];
      if (!categories.includes(clean.category) && categories.length < Number(plan.max_categories)) {
        await base44.asServiceRole.entities.Business.update(business.id, {
          categories: [...categories, clean.category],
        });
      }
    }

    return { ok: true, item: created };
  });

export const deleteOnboardingItem = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().trim().min(1).max(60) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user.email);
    if (!business) return { ok: false };

    const product = await base44.asServiceRole.entities.BusinessProduct.get(data.id).catch(() => null);
    if (!product || product.business_id !== business.id) {
      throw Object.assign(new Error("Contenu introuvable."), { status: 404 });
    }
    await base44.asServiceRole.entities.BusinessProduct.delete(product.id);
    return { ok: true };
  });

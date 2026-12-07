import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { planForBusiness, rows } from "@/lib/plan-limits.server";

// Catégories de la vitrine gérées par le commerçant connecté : nom, image,
// visibilité et ordre. Toutes les vérifications de forfait sont serveur.

async function myBusiness(base44, user) {
  if (!user?.email) return null;
  const page = await base44.asServiceRole.entities.Business.filter(
    { owner_email: user.email },
    { sort: "-created_date", limit: 1 }
  );
  return rows(page)[0] || null;
}

async function ownedBusiness(base44, user) {
  const business = await myBusiness(base44, user);
  if (!business) throw Object.assign(new Error("Espace commerçant introuvable"), { status: 403 });
  return business;
}

/** Catégories normalisées, avec repli sur les anciens noms enregistrés. */
export function categoryList(business) {
  const items = Array.isArray(business?.category_items) ? business.category_items : [];
  const source = items.length
    ? items
    : (Array.isArray(business?.categories) ? business.categories : []).map((name) => ({ name, image: "" }));
  return source
    .filter((c) => c && String(c.name || "").trim())
    .map((c, i) => ({
      name: String(c.name).trim(),
      image: c.image || "",
      active: c.active !== false,
      order: Number.isFinite(Number(c.order)) ? Number(c.order) : i,
    }))
    .sort((a, b) => a.order - b.order)
    .map((c, i) => ({ ...c, order: i }));
}

async function writeCategories(base44, business, items) {
  const cleaned = items.map((c, i) => ({ ...c, order: i }));
  await base44.asServiceRole.entities.Business.update(business.id, {
    category_items: cleaned,
    categories: cleaned.map((c) => c.name),
  });
  return cleaned;
}

export const getMyCategories = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user);
    if (!business) return null;

    const [productsPage, plan] = await Promise.all([
      base44.asServiceRole.entities.BusinessProduct.filter(
        { business_id: business.id },
        { sort: "sort_order", limit: 500 }
      ),
      planForBusiness(base44, business),
    ]);

    return {
      business: { id: business.id, name: business.name, slug: business.slug },
      categories: categoryList(business),
      products: rows(productsPage).map((p) => ({
        id: p.id,
        name: p.name,
        image: p.image || "",
        category: p.category || "",
      })),
      plan: { name: plan.name, max_categories: plan.max_categories },
    };
  });

export const saveMyCategory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      original: z.string().trim().max(40).optional(),
      category: z.object({
        name: z.string().trim().min(1).max(40),
        image: z.string().trim().max(700).optional(),
        active: z.boolean().optional(),
      }),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await ownedBusiness(base44, context.user);
    const plan = await planForBusiness(base44, business);
    const max = Number(plan.max_categories) || 0;
    if (max <= 0) {
      throw Object.assign(
        new Error("Les catégories ne sont pas incluses dans votre forfait. Passez à un forfait supérieur pour les activer."),
        { status: 403 }
      );
    }

    const items = categoryList(business);
    const name = data.category.name.trim();
    const original = data.original || "";
    const existing = original ? items.find((c) => c.name === original) : null;

    if (!existing && items.length >= max) {
      throw Object.assign(new Error(`Votre forfait autorise ${max} catégories.`), { status: 400 });
    }
    if (items.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.name !== original)) {
      throw Object.assign(new Error("Une catégorie porte déjà ce nom."), { status: 400 });
    }

    const image = data.category.image !== undefined ? data.category.image : existing?.image || "";
    const next = existing
      ? items.map((c) =>
          c.name === original
            ? { ...c, name, image, active: data.category.active === undefined ? c.active : data.category.active }
            : c
        )
      : [...items, { name, image, active: data.category.active !== false, order: items.length }];

    const saved = await writeCategories(base44, business, next);

    // Les produits suivent le renommage : aucune perte d'association.
    if (existing && original && original !== name) {
      await base44.asServiceRole.entities.BusinessProduct.updateMany(
        { business_id: business.id, category: original },
        { $set: { category: name } }
      );
    }

    return { ok: true, categories: saved };
  });

export const deleteMyCategory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ name: z.string().trim().min(1).max(40) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await ownedBusiness(base44, context.user);
    const items = categoryList(business);
    const saved = await writeCategories(
      base44,
      business,
      items.filter((c) => c.name !== data.name)
    );

    // Les produits restent en boutique, sans catégorie.
    await base44.asServiceRole.entities.BusinessProduct.updateMany(
      { business_id: business.id, category: data.name },
      { $set: { category: "" } }
    );
    return { ok: true, categories: saved };
  });

export const reorderMyCategories = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ names: z.array(z.string().trim().min(1).max(40)).min(1).max(60) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await ownedBusiness(base44, context.user);
    const items = categoryList(business);
    const ordered = data.names
      .map((name) => items.find((c) => c.name === name))
      .filter(Boolean)
      .concat(items.filter((c) => !data.names.includes(c.name)));
    const saved = await writeCategories(base44, business, ordered);
    return { ok: true, categories: saved };
  });

// Associer un produit à une catégorie (ou le retirer avec une valeur vide).
export const setProductCategory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      productId: z.string().trim().min(1).max(60),
      category: z.string().trim().max(40),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await ownedBusiness(base44, context.user);

    const product = await base44.asServiceRole.entities.BusinessProduct.get(data.productId).catch(() => null);
    if (!product || product.business_id !== business.id) {
      throw Object.assign(new Error("Produit introuvable."), { status: 404 });
    }
    if (data.category && !categoryList(business).some((c) => c.name === data.category)) {
      throw Object.assign(new Error("Catégorie inconnue."), { status: 400 });
    }

    await base44.asServiceRole.entities.BusinessProduct.update(product.id, { category: data.category });
    return { ok: true };
  });

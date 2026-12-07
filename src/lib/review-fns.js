import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { merchantSessionBusiness, rows } from "@/lib/merchant-token.server";
import { rateLimit } from "@/lib/security.server";

// Avis clients : dépôt public depuis la page de la boutique, modération par le
// commerçant (compte connecté ou lien d'accès personnel).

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

function summarize(reviews) {
  const count = reviews.length;
  const total = reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0);
  return {
    count,
    average: count ? Math.round((total / count) * 10) / 10 : 0,
    distribution: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: reviews.filter((review) => Number(review.rating) === stars).length,
    })),
  };
}

const publicReview = (review) => ({
  id: review.id,
  customer_name: review.customer_name || "Client",
  rating: Number(review.rating) || 0,
  comment: review.comment || "",
  product_name: review.product_name || "",
  created_date: review.created_date,
});

/** Avis publiés d'une boutique (page publique). */
export const getBusinessReviews = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = rows(
      await base44.asServiceRole.entities.Business.filter({ slug: data.slug }, { limit: 1 })
    )[0];
    if (!business || business.status !== "PUBLISHED" || business.page_status === "SUSPENDED") return null;

    const reviews = rows(
      await base44.asServiceRole.entities.BusinessReview.filter(
        { business_id: business.id, status: "APPROVED" },
        { sort: "-created_date", limit: 60 }
      )
    ).map(publicReview);

    return { summary: summarize(reviews), reviews };
  });

/** Dépôt d'un avis par un client, sans compte : il reste en attente de validation. */
export const submitBusinessReview = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().trim().min(1).max(80),
      name: z.string().trim().min(2).max(40),
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().max(600).optional(),
      productId: z.string().trim().max(60).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    rateLimit("review", { limit: 5, windowMs: 600_000 });
    const base44 = context.getBase44();
    const business = rows(
      await base44.asServiceRole.entities.Business.filter({ slug: data.slug }, { limit: 1 })
    )[0];
    if (!business || business.status !== "PUBLISHED") {
      throw Object.assign(new Error("Cette boutique n'est plus disponible."), { status: 404 });
    }

    const product = data.productId
      ? await base44.asServiceRole.entities.BusinessProduct.get(data.productId).catch(() => null)
      : null;

    await base44.asServiceRole.entities.BusinessReview.create({
      business_id: business.id,
      owner_email: business.owner_email || "",
      customer_name: data.name,
      rating: data.rating,
      comment: data.comment || "",
      product_id: product && product.business_id === business.id ? product.id : "",
      product_name: product && product.business_id === business.id ? product.name : "",
      status: "PENDING",
      source: "page",
    });

    return { ok: true };
  });

/** Tous les avis du commerce, pour la modération. */
export const getMyReviews = createServerFn({ method: "POST" }).handler(async ({ context }) => {
  const base44 = context.getBase44();
  const business = await currentBusiness(base44);
  if (!business) return null;

  const all = rows(
    await base44.asServiceRole.entities.BusinessReview.filter(
      { business_id: business.id },
      { sort: "-created_date", limit: 300 }
    )
  );

  return {
    business: { id: business.id, name: business.name, slug: business.slug },
    reviews: all.map((review) => ({ ...publicReview(review), status: review.status || "PENDING" })),
    summary: summarize(all.filter((review) => (review.status || "PENDING") === "APPROVED")),
    pending: all.filter((review) => (review.status || "PENDING") === "PENDING").length,
  };
});

export const setMyReviewStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().trim().min(1).max(60),
      status: z.enum(["APPROVED", "HIDDEN", "PENDING"]),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await sessionBusiness(base44);
    const review = await base44.asServiceRole.entities.BusinessReview.get(data.id).catch(() => null);
    if (!review || review.business_id !== business.id) {
      throw Object.assign(new Error("Avis introuvable."), { status: 404 });
    }
    await base44.asServiceRole.entities.BusinessReview.update(review.id, { status: data.status });
    return { ok: true };
  });

export const deleteMyReview = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().trim().min(1).max(60) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await sessionBusiness(base44);
    const review = await base44.asServiceRole.entities.BusinessReview.get(data.id).catch(() => null);
    if (!review || review.business_id !== business.id) {
      throw Object.assign(new Error("Avis introuvable."), { status: 404 });
    }
    await base44.asServiceRole.entities.BusinessReview.delete(review.id);
    return { ok: true };
  });

import { isStoryLive, planLimits } from "@/lib/plan-limits";

export const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

// Forfait réellement appliqué : tant que le paiement du forfait choisi n'est
// pas confirmé, seules les limites de base s'appliquent (aucune catégorie,
// 4 produits, pas de Stories). Le forfait payé est appliqué dès la
// confirmation du paiement.
export function planFromOrder(business, order, offer) {
  // Seul un paiement confirmé active un forfait payant. Une commande en
  // attente ne donne aucun droit supplémentaire : le forfait gratuit reste
  // appliqué, et la boutique reste publiée.
  if (order?.payment_status !== "CONFIRMED") {
    return {
      ...planLimits(null),
      order_id: order?.id || "",
      locked: false,
      pending_plan: order?.offer_name || "",
    };
  }
  return { ...planLimits(offer, order?.offer_name || ""), order_id: order?.id || "", locked: false };
}

// Forfait réellement appliqué à un commerce : la dernière commande liée à la
// boutique détermine l'offre, donc les limites et les droits.
export async function planForBusiness(base44, business) {
  if (!business?.id) return planLimits(null);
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
  return planFromOrder(business, order, offer);
}

// ------------------------------------------------------- Verrou d'abonnement

// Une boutique reste verrouillée tant que le paiement du forfait n'est pas
// confirmé. L'état est recalculé à chaque lecture à partir de la dernière
// commande : le déblocage comme le reverrouillage sont donc automatiques,
// sans action manuelle ni tâche planifiée.
export function subscriptionState(business, order) {
  const payment = order?.payment_status || "";
  const base = {
    plan_name: order?.offer_name || "",
    payment_status: payment,
    order_number: order?.order_number || "",
  };

  // Seule une suspension administrative bloque l'espace. L'absence de
  // paiement ne bloque plus rien : le forfait gratuit publie la boutique.
  const blocked = business?.status === "SUSPENDED" || business?.page_status === "SUSPENDED";
  if (blocked) return { ...base, locked: true, blocked: true, reason: "suspended" };
  if (payment === "CONFIRMED" || business?.status === "PUBLISHED") {
    return { ...base, locked: false, blocked: false, reason: "active" };
  }
  if (!order) return { ...base, locked: false, blocked: false, reason: "free" };
  if (payment === "PENDING") return { ...base, locked: false, blocked: false, reason: "pending" };
  return { ...base, locked: false, blocked: false, reason: "free" };
}

export async function subscriptionForBusiness(base44, business) {
  if (!business?.id) return subscriptionState(null, null);
  const order =
    rows(
      await base44.asServiceRole.entities.Order.filter(
        { business_id: business.id },
        { sort: "-created_date", limit: 1 }
      )
    )[0] || null;
  return subscriptionState(business, order);
}

export async function businessStories(base44, businessId) {
  return rows(
    await base44.asServiceRole.entities.BusinessStory.filter(
      { business_id: businessId },
      { sort: "sort_order", limit: 200 }
    )
  );
}

export async function activeStories(base44, businessId) {
  const list = await businessStories(base44, businessId);
  return list.filter((story) => isStoryLive(story));
}

// Expiration calculée et persistée côté serveur : aucune dépendance à un timer
// du navigateur. Idempotent, appelé à chaque lecture ou écriture des Stories.
export async function expireStories(base44, businessId) {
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
  return expired.length;
}

// La section Stories d'une vitrine peut être coupée sans supprimer les Stories.
export async function storiesSectionActive(business) {
  const sections = Array.isArray(business?.sections) ? business.sections : [];
  const entry = sections.find((s) => s.key === "stories");
  return entry ? entry.active !== false : true;
}

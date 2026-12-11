import { isStoryLive, PLAN_TIERS, planLimits, planTier, planValidity } from "@/lib/plan-limits";

export const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

export const PLAN_PERIOD_DAYS = 31;
const DAY = 86400000;

// Date de fin de la période payée : stockée sur la boutique à chaque paiement
// confirmé (frais d'intégration ou mensualité). Pour les anciennes commandes
// sans date enregistrée, 30 jours après la confirmation.
export function paidUntil(business, paidOrder) {
  const stored = business?.plan_paid_until ? new Date(business.plan_paid_until) : null;
  if (stored && !Number.isNaN(stored.getTime())) return stored;
  if (paidOrder?.payment_status !== "CONFIRMED") return null;
  const start = new Date(paidOrder.updated_date || paidOrder.created_date || Date.now());
  return new Date(start.getTime() + PLAN_PERIOD_DAYS * DAY);
}

export function billingState(business, paidOrder, offer) {
  const end = paidUntil(business, paidOrder);
  if (!paidOrder || !end) return null;
  const daysLeft = Math.ceil((end.getTime() - Date.now()) / DAY);
  return {
    plan_name: offer?.name || paidOrder.offer_name || "",
    offer_id: offer?.id || paidOrder.offer_id || "",
    paid_until: end.toISOString(),
    days_left: Math.max(0, daysLeft),
    expired: daysLeft <= 0,
    monthly_price: Number(offer?.monthly_price ?? 1500) || 0,
  };
}

// Forfait réellement appliqué : celui du dernier paiement confirmé, tant que
// la période payée (30 jours, prolongée par chaque mensualité) n'est pas
// dépassée. Sinon, ou sans paiement, ce sont les limites gratuites.
export function planFromOrder(business, order, offer, latestOrder = order) {
  const pending = latestOrder && latestOrder.payment_status !== "CONFIRMED" ? latestOrder.offer_name || "" : "";
  if (order?.payment_status !== "CONFIRMED") {
    return { ...planLimits(null), order_id: order?.id || "", locked: false, pending_plan: pending };
  }
  const billing = billingState(business, order, offer);
  if (billing?.expired) {
    return {
      ...planLimits(null),
      order_id: order.id,
      locked: false,
      pending_plan: pending,
      expired_plan: billing.plan_name,
      billing,
    };
  }
  return {
    ...planLimits(offer, order?.offer_name || ""),
    order_id: order?.id || "",
    locked: false,
    pending_plan: pending,
    billing,
  };
}

// Dernière commande (quel que soit son état) et dernier paiement confirmé.
export async function businessOrders(base44, businessId) {
  const [latestPage, paidPage] = await Promise.all([
    base44.asServiceRole.entities.Order.filter({ business_id: businessId }, { sort: "-created_date", limit: 1 }),
    base44.asServiceRole.entities.Order.filter(
      { business_id: businessId, payment_status: "CONFIRMED" },
      { sort: "-updated_date", limit: 1 }
    ),
  ]);
  return { latest: rows(latestPage)[0] || null, paid: rows(paidPage)[0] || null };
}

// --------------------------------------------------------- Accès offert (VIP)

// Boutiques à qui l'administrateur offre l'accès illimité : elles reçoivent le
// forfait le plus complet (Premium), ne sont jamais facturées ni bloquées pour
// défaut de paiement. Seule une suspension administrative les arrête encore.
export const isVip = (business) => business?.vip_access === true;

let premiumCache = { offer: undefined, expires: 0 };
export async function premiumOffer(base44) {
  if (premiumCache.offer !== undefined && premiumCache.expires > Date.now()) return premiumCache.offer;
  const list = rows(await base44.asServiceRole.entities.Offer.list({ sort: "-price", limit: 50 }).catch(() => []));
  const offer = list.find((o) => planTier(o) === "premium") || list[0] || null;
  premiumCache = { offer, expires: Date.now() + 5 * 60 * 1000 };
  return offer;
}

export async function vipPlan(base44, business) {
  const offer = await premiumOffer(base44);
  const base = offer ? planLimits(offer) : { ...planLimits(null), tier: "premium" };
  return {
    ...base,
    name: `${offer?.name || "Premium"} · Accès offert`,
    tier: "premium",
    promo_badges: true,
    stats_enabled: true,
    max_products: Math.max(base.max_products || 0, PLAN_TIERS.premium.max_products),
    max_gallery: Math.max(base.max_gallery || 0, PLAN_TIERS.premium.max_gallery),
    vip: true,
    vip_since: business?.vip_since || "",
    order_id: "",
    locked: false,
    pending_plan: "",
    billing: null,
  };
}

// Forfait réellement appliqué à un commerce (limites et droits).
export async function planForBusiness(base44, business) {
  if (!business?.id) return planLimits(null);
  if (isVip(business)) return vipPlan(base44, business);
  const { latest, paid } = await businessOrders(base44, business.id);
  const offerId = business.plan_offer_id || paid?.offer_id;
  const offer = offerId ? await base44.asServiceRole.entities.Offer.get(offerId).catch(() => null) : null;
  return planFromOrder(business, paid, offer, latest);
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
  if (isVip(business)) return { ...base, plan_name: "Accès offert", locked: false, blocked: false, reason: "vip" };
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

// Statistiques : réservées au forfait qui les inclut (Premium) et à une période
// payée en cours. Lecture légère (offre gardée 5 minutes en mémoire) car elle
// est faite à chaque visite d'une vitrine.
const offerCache = new Map();

export async function statsEnabledFor(base44, business) {
  if (isVip(business)) return true;
  const until = business?.plan_paid_until ? new Date(business.plan_paid_until).getTime() : 0;
  if (!business?.plan_offer_id || !until || until < Date.now()) return false;
  const id = business.plan_offer_id;
  const cached = offerCache.get(id);
  let offer = cached && cached.expires > Date.now() ? cached.offer : undefined;
  if (offer === undefined) {
    offer = await base44.asServiceRole.entities.Offer.get(id).catch(() => null);
    offerCache.set(id, { offer, expires: Date.now() + 5 * 60 * 1000 });
  }
  return planLimits(offer).stats_enabled === true;
}

// Accès à la boutique : une boutique dont l'abonnement n'est pas à jour est
// mise hors ligne et son espace bloqué jusqu'au paiement.
//  - forfait payant : actif jusqu'à la fin de la période payée (31 jours) ;
//  - forfait gratuit : actif pendant les 30 jours offerts ;
//  - boutiques gérées par Saly Boutik (sans commerçant propriétaire) : jamais bloquées.
export function accessState(business, plan) {
  if (!business) return { blocked: false, reason: "active" };
  if (business.status === "SUSPENDED" || business.page_status === "SUSPENDED") {
    return { blocked: true, reason: "suspended" };
  }
  if (isVip(business)) return { blocked: false, reason: "vip", plan_name: "Accès offert" };
  if (!String(business.owner_email || "").trim()) return { blocked: false, reason: "managed" };

  const billing = plan?.billing || null;
  if (billing) {
    return billing.expired
      ? { blocked: true, reason: "expired", plan_name: billing.plan_name, monthly_price: billing.monthly_price, ends_at: billing.paid_until }
      : { blocked: false, reason: "active", plan_name: billing.plan_name, monthly_price: billing.monthly_price, ends_at: billing.paid_until };
  }
  const free = planValidity(business, { tier: "free" });
  if (free?.expired) return { blocked: true, reason: "free_ended", ends_at: free.expires_at };
  return { blocked: false, reason: "free", ends_at: free?.expires_at || "" };
}

// Période en cours affichée au commerçant (décompte) : gratuite ou payée.
export function periodOf(business, plan) {
  if (isVip(business) || plan?.vip) return { kind: "vip", plan_name: plan?.name || "Premium · Accès offert", start: business?.vip_since || "", expires_at: "", days_left: null, expired: false };
  const billing = plan?.billing;
  if (billing) {
    const end = new Date(billing.paid_until);
    return {
      kind: "paid",
      plan_name: billing.plan_name,
      monthly_price: billing.monthly_price,
      start: new Date(end.getTime() - PLAN_PERIOD_DAYS * DAY).toISOString(),
      expires_at: billing.paid_until,
      days_left: billing.days_left,
      expired: billing.expired,
      days: PLAN_PERIOD_DAYS,
    };
  }
  const free = planValidity(business, { tier: "free" });
  return free ? { kind: "free", ...free } : null;
}

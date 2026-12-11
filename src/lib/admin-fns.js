import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { withinLimit } from "@/lib/security.server";
import { authSignIns } from "@/lib/supabase-admin.server";
import { accessState } from "@/lib/plan-limits.server";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);
const DAY = 86400000;
const pad2 = (n) => String(n).padStart(2, "0");

const ms = (value) => {
  if (!value) return 0;
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : 0;
};

const dayKey = (value) => {
  const d = new Date(value);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
};

const pctOf = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
const deltaOf = (a, b) => (b > 0 ? Math.round(((a - b) / b) * 100) : a > 0 ? 100 : 0);
const uniq = (list) => [...new Set(list.filter(Boolean))];
const sumOf = (list, fn) => list.reduce((total, item) => total + (Number(fn(item)) || 0), 0);

export const PLATFORM_EVENT_TYPES = [
  "visitor_started", "signup_started", "signup_completed", "shop_created", "shop_configured", "shop_published", "storefront_viewed",
  "product_viewed", "product_details_opened", "whatsapp_clicked", "phone_clicked", "social_link_clicked", "order_started",
  "order_submitted", "plan_viewed", "plan_selected", "payment_started", "payment_redirected", "payment_succeeded", "payment_failed",
  "payment_pending",
];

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

const TARGET_LABELS = {
  whatsapp: "WhatsApp",
  whatsapp_group: "Groupe WhatsApp",
  phone: "Appel",
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  snapchat: "Snapchat",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  telegram: "Telegram",
  messenger: "Messenger",
  pinterest: "Pinterest",
  x: "X",
  email: "Email",
  location: "Localisation",
  maps: "Localisation",
  website: "Site web",
  vcard: "Contact enregistré",
  catalogue: "Catalogue",
  qr: "QR Code",
};

const DEVICE_LABELS = { mobile: "Mobile", desktop: "Ordinateur", tablet: "Tablette", unknown: "Non mesuré" };

function assertAdmin(context) {
  if (context.user?.role !== "admin") {
    throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
  }
}

function groupCount(list, keyFn) {
  const map = new Map();
  list.forEach((item) => {
    const key = keyFn(item);
    if (key === undefined || key === null || key === "") return;
    map.set(key, (map.get(key) || 0) + 1);
  });
  return map;
}

function funnelSteps(steps) {
  const first = steps[0]?.value || 0;
  return steps.map((step, index) => {
    const prev = index === 0 ? step.value : steps[index - 1].value;
    const drop = index === 0 ? 0 : Math.max(0, prev - step.value);
    return {
      label: step.label,
      value: step.value,
      pct: pctOf(step.value, first),
      drop,
      dropRate: pctOf(drop, prev),
      conversion: index === 0 ? 100 : pctOf(step.value, prev),
    };
  });
}

async function collect(base44) {
  const safe = (promise) => promise.catch(() => []);
  const [users, businesses, orders, payments, visits, events, platform, drafts, offers] = await Promise.all([
    safe(base44.asServiceRole.entities.User.list()),
    safe(base44.asServiceRole.entities.Business.list({ sort: "-created_date", limit: 1000 })),
    safe(base44.asServiceRole.entities.Order.list({ sort: "-created_date", limit: 2000 })),
    safe(base44.asServiceRole.entities.Payment.list({ sort: "-created_date", limit: 2000 })),
    safe(base44.asServiceRole.entities.SiteVisit.list({ sort: "-created_date", limit: 5000 })),
    safe(base44.asServiceRole.entities.AnalyticsEvent.list({ sort: "-created_date", limit: 3000 })),
    safe(base44.asServiceRole.entities.PlatformEvent.list({ sort: "-created_date", limit: 5000 })),
    safe(base44.asServiceRole.entities.BusinessPageDraft.list({ limit: 1000 })),
    safe(base44.asServiceRole.entities.Offer.list({ limit: 50 })),
  ]);

  return {
    users: rows(users),
    businesses: rows(businesses),
    orders: rows(orders),
    payments: rows(payments),
    visits: rows(visits),
    events: rows(events),
    platform: rows(platform),
    drafts: rows(drafts),
    offers: rows(offers),
  };
}

function buildOverview(d, opts) {
  const F = ms(opts.from);
  const T = ms(opts.to);
  const PF = ms(opts.prevFrom);
  const PT = ms(opts.prevTo);
  const abandonHours = Number(opts.abandonHours) || 48;
  const now = Date.now();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const t0 = today.getTime();
  const w0 = t0 - 6 * DAY;
  const m0 = t0 - 29 * DAY;

  const inR = (value) => {
    const t = ms(value);
    return t >= F && t <= T;
  };
  const inP = (value) => {
    const t = ms(value);
    return t >= PF && t <= PT;
  };
  const after = (value, at) => ms(value) >= at;
  const olderThan = (value, hours) => ms(value) > 0 && now - ms(value) > hours * 3600000;

  const { users, businesses, orders, payments, visits, events, platform, drafts } = d;
  const orderById = new Map(orders.map((o) => [o.id, o]));
  const businessById = new Map(businesses.map((b) => [b.id, b]));

  const isPublished = (b) => b.status === "PUBLISHED" || b.page_status === "PUBLISHED";
  const isSuspended = (b) => b.status === "SUSPENDED" || b.status === "INACTIVE" || b.page_status === "SUSPENDED";
  const isDraft = (b) => !isPublished(b) && !isSuspended(b);

  // ---------------------------------------------------------------- Utilisateurs
  const activeOwners = new Set(businesses.filter((b) => isPublished(b) && b.owner_email).map((b) => b.owner_email));
  const signupsInRange = users.filter((u) => inR(u.created_date)).length;
  const prevSignups = users.filter((u) => inP(u.created_date)).length;
  const startedSessions = uniq(platform.filter((e) => e.event_type === "signup_started" && inR(e.created_date)).map((e) => e.session_key));
  const completedSessions = uniq(platform.filter((e) => e.event_type === "signup_completed" && inR(e.created_date)).map((e) => e.session_key));
  const completedCount = Math.max(signupsInRange, completedSessions.length);
  // Un compte créé implique une inscription commencée, même avant le suivi.
  const startedCount = Math.max(startedSessions.length, completedSessions.length, completedCount);

  const userBlock = {
    total: users.length,
    today: users.filter((u) => after(u.created_date, t0)).length,
    last7: users.filter((u) => after(u.created_date, w0)).length,
    last30: users.filter((u) => after(u.created_date, m0)).length,
    inRange: signupsInRange,
    prevInRange: prevSignups,
    delta: deltaOf(signupsInRange, prevSignups),
    started: startedCount,
    completed: completedCount,
    abandoned: Math.max(0, startedCount - completedCount),
    active: activeOwners.size,
    inactive: Math.max(0, users.length - activeOwners.size),
  };

  // ------------------------------------------------------------------- Boutiques
  const viewsAll = events.filter((e) => e.event_type === "page_view" && e.business_id);
  const bizWithVisits = new Set(viewsAll.map((e) => e.business_id));
  const bizActive7 = new Set(viewsAll.filter((e) => after(e.created_date, now - 7 * DAY)).map((e) => e.business_id));
  const bizActive30 = new Set(viewsAll.filter((e) => after(e.created_date, now - 30 * DAY)).map((e) => e.business_id));
  const createdInRange = businesses.filter((b) => inR(b.created_date));
  const publishedInRange = businesses.filter((b) => (b.published_at ? inR(b.published_at) : isPublished(b) && inR(b.created_date)));

  const businessBlock = {
    total: businesses.length,
    published: businesses.filter(isPublished).length,
    draft: businesses.filter(isDraft).length,
    suspended: businesses.filter(isSuspended).length,
    withVisits: bizWithVisits.size,
    active7: bizActive7.size,
    active30: bizActive30.size,
    created: createdInRange.length,
    publishedInRange: publishedInRange.length,
    delta: deltaOf(createdInRange.length, businesses.filter((b) => inP(b.created_date)).length),
  };

  // ---------------------------------------------------------------------- Trafic
  const visitsIn = visits.filter((v) => inR(v.created_date));
  const viewsIn = events.filter((e) => e.event_type === "page_view" && inR(e.created_date));
  const sessionsInRange = uniq([...visitsIn.map((v) => v.session_key), ...viewsIn.map((e) => e.session_key)]);
  const sessionsSince = (at) =>
    uniq([
      ...visits.filter((v) => after(v.created_date, at)).map((v) => v.session_key),
      ...events.filter((e) => e.event_type === "page_view" && after(e.created_date, at)).map((e) => e.session_key),
    ]).length;

  const sourceMap = groupCount(visitsIn, (v) => v.source || "direct");
  const deviceMap = groupCount(visitsIn, (v) => v.device || "unknown");

  const pageMap = new Map();
  viewsIn.forEach((e) => {
    const path = e.path || "/";
    const row = pageMap.get(path) || { key: path, label: businessById.get(e.business_id)?.name || path, value: 0 };
    row.value += 1;
    pageMap.set(path, row);
  });

  const bizViewMap = new Map();
  viewsIn.forEach((e) => {
    if (!e.business_id) return;
    const row = bizViewMap.get(e.business_id) || { key: e.business_id, label: businessById.get(e.business_id)?.name || "Boutique supprimée", value: 0 };
    row.value += 1;
    bizViewMap.set(e.business_id, row);
  });

  const trafficBlock = {
    uniqueVisitors: sessionsInRange.length,
    siteVisits: visitsIn.length,
    pageViews: viewsIn.length,
    today: sessionsSince(t0),
    last7: sessionsSince(w0),
    last30: sessionsSince(m0),
    prevVisitors: uniq([
      ...visits.filter((v) => inP(v.created_date)).map((v) => v.session_key),
      ...events.filter((e) => e.event_type === "page_view" && inP(e.created_date)).map((e) => e.session_key),
    ]).length,
    sources: [...sourceMap.entries()].map(([key, value]) => ({ key, label: SOURCE_LABELS[key] || key, value })).sort((a, b) => b.value - a.value),
    devices: [...deviceMap.entries()].map(([key, value]) => ({ key, label: DEVICE_LABELS[key] || key, value })).sort((a, b) => b.value - a.value),
    topPages: [...pageMap.values()].sort((a, b) => b.value - a.value).slice(0, 6),
    topBusinesses: [...bizViewMap.values()].sort((a, b) => b.value - a.value).slice(0, 6),
  };
  trafficBlock.delta = deltaOf(trafficBlock.uniqueVisitors, trafficBlock.prevVisitors);

  // ---------------------------------------------------------------- Interactions
  const clicksIn = events.filter((e) => e.event_type === "click" && inR(e.created_date));
  const targetMap = groupCount(clicksIn, (e) => e.target || "autre");
  const targetCount = (keys) => keys.reduce((total, key) => total + (targetMap.get(key) || 0), 0);
  const socialTargets = [...targetMap.keys()].filter((k) => !["whatsapp", "whatsapp_group", "phone"].includes(k));
  const interactingSessions = uniq(clicksIn.map((e) => e.session_key));

  const interactionBlock = {
    totalClicks: clicksIn.length,
    whatsapp: targetCount(["whatsapp", "whatsapp_group"]),
    phone: targetCount(["phone"]),
    social: targetCount(socialTargets),
    productViews: events.filter((e) => e.event_type === "product_view" && inR(e.created_date)).length,
    productWhatsapp: events.filter((e) => e.event_type === "product_whatsapp" && inR(e.created_date)).length,
    scans: events.filter((e) => e.event_type === "scan" && inR(e.created_date)).length,
    detailsOpened: platform.filter((e) => e.event_type === "product_details_opened" && inR(e.created_date)).length,
    orderClicks: Math.max(
      platform.filter((e) => e.event_type === "order_started" && inR(e.created_date)).length,
      visitsIn.filter((v) => v.reached_order === true).length
    ),
    sessions: interactingSessions.length,
    rate: pctOf(interactingSessions.length, sessionsInRange.length),
    byTarget: [...targetMap.entries()]
      .map(([key, value]) => ({ key, label: TARGET_LABELS[key] || key, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8),
  };

  // -------------------------------------------------------------------- Commandes
  const ordersIn = orders.filter((o) => inR(o.created_date));
  const paid = (o) => o.payment_status === "CONFIRMED";
  const abandonedOrder = (o) => !paid(o) && !["CANCELLED", "REJECTED"].includes(o.payment_status) && olderThan(o.created_date, abandonHours);
  const orderBizMap = new Map();
  ordersIn.forEach((o) => {
    const key = o.business_id || "direct";
    const row = orderBizMap.get(key) || { key, label: businessById.get(key)?.name || o.customer_name || "Commande directe", value: 0 };
    row.value += 1;
    orderBizMap.set(key, row);
  });

  const orderBlock = {
    total: ordersIn.length,
    prevTotal: orders.filter((o) => inP(o.created_date)).length,
    today: orders.filter((o) => after(o.created_date, t0)).length,
    last7: orders.filter((o) => after(o.created_date, w0)).length,
    last30: orders.filter((o) => after(o.created_date, m0)).length,
    pending: ordersIn.filter((o) => ["PENDING", "UNPAID"].includes(o.payment_status)).length,
    confirmed: ordersIn.filter(paid).length,
    cancelled: ordersIn.filter((o) => o.payment_status === "CANCELLED").length,
    failed: ordersIn.filter((o) => o.payment_status === "REJECTED").length,
    abandoned: ordersIn.filter(abandonedOrder).length,
    value: sumOf(ordersIn, (o) => o.amount),
    confirmedValue: sumOf(ordersIn.filter(paid), (o) => o.amount),
    topBusinesses: [...orderBizMap.values()].sort((a, b) => b.value - a.value).slice(0, 6),
  };
  orderBlock.delta = deltaOf(orderBlock.total, orderBlock.prevTotal);

  // ------------------------------------- Paiements et revenus (commandes confirmées)
  // Le statut de paiement d'une commande est posé côté serveur par la
  // notification du fournisseur : seule source de vérité du chiffre d'affaires.
  const confirmedIn = ordersIn.filter(paid);
  const prevConfirmed = orders.filter((o) => inP(o.created_date) && paid(o));
  const revenueSince = (at) => sumOf(orders.filter((o) => paid(o) && after(o.created_date, at)), (o) => o.amount);
  const failedNow = ordersIn.filter((o) => o.payment_status === "REJECTED").length;
  const failedPrev = orders.filter((o) => inP(o.created_date) && o.payment_status === "REJECTED").length;

  const offerRevenue = new Map();
  confirmedIn.forEach((o) => {
    const name = o.offer_name || "Forfait";
    const row = offerRevenue.get(name) || { key: name, label: name, value: 0, count: 0 };
    row.value += Number(o.amount) || 0;
    row.count += 1;
    offerRevenue.set(name, row);
  });

  const paymentBlock = {
    succeeded: confirmedIn.length,
    failed: failedNow,
    pending: orderBlock.pending,
    abandoned: orderBlock.abandoned,
    revenue: sumOf(confirmedIn, (o) => o.amount),
    revenueToday: revenueSince(t0),
    revenueWeek: revenueSince(w0),
    revenueMonth: revenueSince(m0),
    prevRevenue: sumOf(prevConfirmed, (o) => o.amount),
    byOffer: [...offerRevenue.values()].sort((a, b) => b.value - a.value),
  };
  paymentBlock.delta = deltaOf(paymentBlock.revenue, paymentBlock.prevRevenue);

  // ----------------------------------------------------------------- Abonnements
  const lastPaid = new Map();
  orders.filter(paid).forEach((o) => {
    if (!o.business_id) return;
    const at = ms(o.created_date);
    const row = lastPaid.get(o.business_id) || { t: 0, count: 0 };
    lastPaid.set(o.business_id, { t: Math.max(row.t, at), count: row.count + 1 });
  });
  const paidEntries = [...lastPaid.values()];
  const renewals = paidEntries.filter((e) => e.count >= 2).length;
  const expiringSoon = paidEntries.filter((e) => {
    const age = now - e.t;
    return age > 23 * DAY && age <= 30 * DAY;
  }).length;
  const expired = [...lastPaid.entries()].filter(([id, entry]) => now - entry.t > 30 * DAY && isPublished(businessById.get(id) || {})).length;
  const offerCount = new Map();
  const offersByBusiness = new Map();
  orders.filter(paid).forEach((o) => {
    const name = o.offer_name || "Forfait";
    offerCount.set(name, (offerCount.get(name) || 0) + 1);
    if (!o.business_id) return;
    const set = offersByBusiness.get(o.business_id) || new Set();
    set.add(name);
    offersByBusiness.set(o.business_id, set);
  });
  const planChanges = [...offersByBusiness.values()].filter((set) => set.size > 1).length;
  const subscriptionBlock = {
    paying: paidEntries.length,
    active: paidEntries.filter((e) => now - e.t <= 30 * DAY).length,
    expired,
    expiringSoon,
    renewals,
    planChanges,
    renewalRate: pctOf(renewals, paidEntries.length),
    topOffers: [...offerCount.entries()]
      .map(([name, value]) => ({ key: name, label: name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6),
  };

  // -------------------------------------------------------------------- Entonnoirs
  const draftsByBusiness = new Map(drafts.map((draft) => [draft.business_id, draft]));
  const isConfigured = (b) => {
    if (["CONFIGURING", "READY", "PUBLISHED"].includes(b.page_status)) return true;
    const draft = draftsByBusiness.get(b.id);
    if (!draft?.data) return false;
    try {
      return Number(JSON.parse(draft.data)?.onboarding_step) >= 4;
    } catch {
      return false;
    }
  };

  // Bornes minimales garanties : commencer un paiement implique d'avoir
  // consulté et choisi un forfait, même avant le suivi des événements.
  const planViewed = Math.max(uniq(platform.filter((e) => e.event_type === "plan_viewed" && inR(e.created_date)).map((e) => e.session_key)).length, ordersIn.length);
  const planSelected = Math.max(uniq(platform.filter((e) => e.event_type === "plan_selected" && inR(e.created_date)).map((e) => e.session_key)).length, ordersIn.length);
  const redirected = Math.max(
    uniq(platform.filter((e) => e.event_type === "payment_redirected" && inR(e.created_date)).map((e) => e.session_key)).length,
    ordersIn.filter((o) => ["PENDING", "CONFIRMED"].includes(o.payment_status)).length
  );

  // Cohorte : les comptes créés sur la période et leurs boutiques, pour un
  // entonnoir comparable étape par étape.
  const newUsers = users.filter((u) => inR(u.created_date));
  const newEmails = new Set(newUsers.map((u) => u.email).filter(Boolean));
  const cohortBusinesses = businesses.filter((b) => newEmails.has(b.owner_email) && inR(b.created_date));
  const paidBusinessIds = new Set(confirmedIn.map((o) => o.business_id).filter(Boolean));
  const unlockedPublished = [...paidBusinessIds].filter((id) => isPublished(businessById.get(id) || {})).length;

  const funnels = {
    signup: funnelSteps([
      { label: "Visiteurs uniques", value: sessionsInRange.length },
      { label: "Inscription commencée", value: userBlock.started },
      { label: "Inscription terminée", value: userBlock.completed },
      { label: "Boutique créée", value: cohortBusinesses.length },
      { label: "Boutique configurée", value: cohortBusinesses.filter(isConfigured).length },
      { label: "Boutique publiée", value: cohortBusinesses.filter(isPublished).length },
    ]),
    payment: funnelSteps([
      { label: "Forfaits consultés", value: planViewed },
      { label: "Forfait choisi", value: planSelected },
      { label: "Paiement commencé", value: ordersIn.length },
      { label: "Redirection fournisseur", value: redirected },
      { label: "Paiement confirmé", value: paymentBlock.succeeded },
      { label: "Boutique débloquée et publiée", value: unlockedPublished },
    ]),
  };

  // ---------------------------------------------------------------------- Séries
  const days = [];
  const startDay = new Date(F);
  startDay.setHours(0, 0, 0, 0);
  const endDay = new Date(T);
  let cursor = new Date(startDay);
  if ((endDay.getTime() - startDay.getTime()) / DAY > 62) {
    cursor = new Date(endDay.getTime() - 62 * DAY);
  }
  while (cursor <= endDay && days.length < 70) {
    days.push({ key: dayKey(cursor), label: `${pad2(cursor.getUTCDate())}/${pad2(cursor.getUTCMonth() + 1)}` });
    cursor = new Date(cursor.getTime() + DAY);
  }

  const series = days.map((day) => ({
    ...day,
    signups: 0,
    visitors: 0,
    businesses: 0,
    published: 0,
    orders: 0,
    payments: 0,
    revenue: 0,
    clicks: 0,
    scans: 0,
  }));
  const index = new Map(days.map((day, i) => [day.key, i]));
  const daySessions = days.map(() => new Set());
  const put = (value, field, amount = 1) => {
    const i = index.get(dayKey(value));
    if (i === undefined) return;
    series[i][field] += amount;
  };

  users.forEach((u) => put(u.created_date, "signups"));
  businesses.forEach((b) => {
    put(b.created_date, "businesses");
    if (b.published_at) put(b.published_at, "published");
  });
  orders.forEach((o) => put(o.created_date, "orders"));
  payments.forEach((p) => {
    if (p.status !== "CONFIRMED") return;
    put(p.confirmed_at || p.created_date, "payments");
    put(p.confirmed_at || p.created_date, "revenue", Number(p.amount) || 0);
  });
  events.forEach((e) => {
    if (e.event_type === "click") put(e.created_date, "clicks");
    if (e.event_type === "scan") put(e.created_date, "scans");
  });
  [...visits, ...events.filter((e) => e.event_type === "page_view")].forEach((item) => {
    const i = index.get(dayKey(item.created_date));
    if (i === undefined || !item.session_key) return;
    daySessions[i].add(item.session_key);
  });
  series.forEach((row, i) => {
    row.visitors = daySessions[i].size;
  });

  // --------------------------------------------------------------------- Alertes
  const alerts = [];
  if (failedNow >= 3 && failedPrev > 0 && failedNow > failedPrev * 1.5) {
    alerts.push({
      id: "failed-payments",
      level: "critical",
      title: "Paiements échoués en hausse",
      description: `${failedNow} échecs sur la période, contre ${failedPrev} sur la période précédente.`,
    });
  }
  if (prevSignups >= 5 && signupsInRange < prevSignups * 0.5) {
    alerts.push({
      id: "signups-down",
      level: "warning",
      title: "Inscriptions en baisse",
      description: `${signupsInRange} inscriptions sur la période, contre ${prevSignups} sur la précédente.`,
    });
  }
  if (paymentBlock.abandoned > 0) {
    alerts.push({
      id: "pending-payments",
      level: "warning",
      title: "Paiements en attente",
      description: `${paymentBlock.abandoned} paiement(s) en attente depuis plus de ${abandonHours} h.`,
    });
  }
  if (expiringSoon > 0) {
    alerts.push({
      id: "expiring",
      level: "warning",
      title: "Boutiques proches de l'expiration",
      description: `${expiringSoon} boutique(s) arrivent à échéance sous 7 jours.`,
    });
  }
  if (visits.length > 0 && platform.length === 0) {
    alerts.push({
      id: "tracking",
      level: "info",
      title: "Suivi des événements incomplet",
      description: "Le trafic est mesuré, mais les étapes de parcours (inscription, forfait, paiement) ne sont pas encore enregistrées.",
    });
  }
  if (funnels.payment[2].value >= 5 && pctOf(funnels.payment[4].value, funnels.payment[2].value) < 40) {
    alerts.push({
      id: "payment-abandon",
      level: "critical",
      title: "Abandon de paiement élevé",
      description: `${funnels.payment[2].value} paiements commencés, ${funnels.payment[4].value} confirmés sur la période.`,
    });
  }

  return {
    abandonHours,
    users: userBlock,
    businesses: businessBlock,
    traffic: trafficBlock,
    interactions: interactionBlock,
    orders: orderBlock,
    payments: paymentBlock,
    subscriptions: subscriptionBlock,
    funnels,
    series,
    alerts,
  };
}

export async function computeAdminOverview(base44, opts) {
  const collected = await collect(base44);
  return buildOverview(collected, opts);
}

export const getAdminOverview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      from: z.string().min(4).max(40),
      to: z.string().min(4).max(40),
      prevFrom: z.string().min(4).max(40),
      prevTo: z.string().min(4).max(40),
      abandonHours: z.number().int().min(1).max(720).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    return computeAdminOverview(base44, data);
  });

export const getAdminUsers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const safe = (promise) => promise.catch(() => []);
    const [usersRaw, businessesRaw, eventsRaw, platformRaw, offersRaw, signIns] = await Promise.all([
      safe(base44.asServiceRole.entities.User.list({ limit: 5000 })),
      safe(base44.asServiceRole.entities.Business.list({ sort: "-created_date", limit: 5000 })),
      safe(base44.asServiceRole.entities.AnalyticsEvent.list({ sort: "-created_date", limit: 3000 })),
      safe(base44.asServiceRole.entities.PlatformEvent.list({ sort: "-created_date", limit: 3000 })),
      safe(base44.asServiceRole.entities.Offer.list({ limit: 50 })),
      authSignIns().catch(() => new Map()),
    ]);
    const offerNames = new Map(rows(offersRaw).map((o) => [o.id, o.name]));

    const users = rows(usersRaw);
    const businesses = rows(businessesRaw);
    const events = rows(eventsRaw);
    const platform = rows(platformRaw);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const t0 = today.getTime();
    const w0 = t0 - 6 * DAY;
    const m0 = t0 - 29 * DAY;

    const byOwner = new Map();
    businesses.forEach((b) => {
      if (!b.owner_email) return;
      const key = String(b.owner_email).toLowerCase();
      const list = byOwner.get(key) || [];
      list.push(b);
      byOwner.set(key, list);
    });

    const visitsByBusiness = new Map();
    events
      .filter((e) => e.event_type === "page_view" && e.session_key)
      .forEach((e) => {
        if (!e.business_id) return;
        const set = visitsByBusiness.get(e.business_id) || new Set();
        set.add(e.session_key);
        visitsByBusiness.set(e.business_id, set);
      });

    const startedSessions = Math.max(uniq(platform.filter((e) => e.event_type === "signup_started").map((e) => e.session_key)).length, users.length);

    const list = users
      .map((u) => {
        const email = String(u.email || "").toLowerCase();
        const biz = (byOwner.get(email) || [])[0] || null;
        const auth = signIns.get(email) || {};
        // Dernière activité connue : connexion, passage dans l'espace ou modification de la boutique.
        const lastActive = Math.max(ms(auth.last_sign_in_at), ms(u.last_seen_at), ms(biz?.updated_date));
        const daysIdle = lastActive ? Math.floor((Date.now() - lastActive) / DAY) : null;
        const activity = daysIdle === null ? "never" : daysIdle <= 7 ? "active" : daysIdle <= 30 ? "idle" : "inactive";
        let access = null;
        if (biz) {
          const until = biz.plan_paid_until ? ms(biz.plan_paid_until) : 0;
          const billing = until
            ? {
                expired: until <= Date.now(),
                plan_name: offerNames.get(biz.plan_offer_id) || "",
                paid_until: new Date(until).toISOString(),
              }
            : null;
          access = accessState(biz, { billing });
        }
        return {
          id: u.id,
          email: u.email,
          full_name: u.full_name || "",
          role: u.role || "user",
          created_date: u.created_date,
          phone: u.phone || biz?.whatsapp || biz?.phone || "",
          last_sign_in_at: auth.last_sign_in_at || null,
          last_active_at: lastActive ? new Date(lastActive).toISOString() : null,
          days_idle: daysIdle,
          activity,
          vip: u.vip_access === true || biz?.vip_access === true,
          vip_note: u.vip_note || biz?.vip_note || "",
          access: access ? { blocked: access.blocked, reason: access.reason, plan_name: access.plan_name || "", ends_at: access.ends_at || "" } : null,
          business: biz
            ? { id: biz.id, name: biz.name, slug: biz.slug, status: biz.status, page_status: biz.page_status, published_at: biz.published_at || null }
            : null,
          visits: biz ? visitsByBusiness.get(biz.id)?.size || 0 : 0,
        };
      })
      .sort((a, b) => ms(b.created_date) - ms(a.created_date));

    const published = businesses.filter((b) => b.status === "PUBLISHED" || b.page_status === "PUBLISHED");

    return {
      totals: {
        total: users.length,
        today: users.filter((u) => ms(u.created_date) >= t0).length,
        last7: users.filter((u) => ms(u.created_date) >= w0).length,
        last30: users.filter((u) => ms(u.created_date) >= m0).length,
        started: startedSessions,
        completed: users.length,
        abandoned: Math.max(0, startedSessions - users.length),
        withShop: byOwner.size,
        published: new Set(published.map((b) => b.owner_email).filter(Boolean)).size,
        admins: users.filter((u) => u.role === "admin").length,
        active7: list.filter((u) => u.activity === "active").length,
        inactive30: list.filter((u) => u.activity === "inactive" || u.activity === "never").length,
        blocked: list.filter((u) => u.access?.blocked).length,
        withPhone: list.filter((u) => u.phone).length,
      },
      users: list,
    };
  });

// Événement de parcours envoyé depuis le site public (aucune donnée sensible).
export const trackPlatformEvent = createServerFn({ method: "POST" })
  .validator(
    z.object({
      eventType: z.enum(PLATFORM_EVENT_TYPES),
      sessionKey: z.string().trim().max(60).optional(),
      businessId: z.string().trim().max(60).optional(),
      source: z.string().trim().max(40).optional(),
      path: z.string().trim().max(160).optional(),
      meta: z.string().trim().max(200).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    if (!withinLimit("platform", { limit: 120, windowMs: 60_000 })) return { ok: true, throttled: true };
    const base44 = context.getBase44();
    let userEmail = "";
    try {
      const me = await base44.auth.me();
      userEmail = me?.email || "";
    } catch {
      userEmail = "";
    }

    await base44.asServiceRole.entities.PlatformEvent.create({
      event_type: data.eventType,
      session_key: data.sessionKey || "",
      user_email: userEmail,
      business_id: data.businessId || "",
      source: data.source || "",
      path: data.path || "",
      meta: data.meta || "",
    });

    return { ok: true };
  });

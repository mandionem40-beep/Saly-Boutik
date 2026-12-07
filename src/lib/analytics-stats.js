import { PLATFORM_BY_KEY } from "@/lib/platforms";

export const RANGE_OPTIONS = [
  { key: "today", label: "Aujourd'hui" },
  { key: "7d", label: "7 derniers jours" },
  { key: "30d", label: "30 derniers jours" },
  { key: "month", label: "Ce mois" },
  { key: "custom", label: "Personnalisé" },
];

export function rangeBounds(key, customFrom, customTo) {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  if (key === "today") return { from: start, to: end };
  if (key === "7d") {
    start.setDate(start.getDate() - 6);
    return { from: start, to: end };
  }
  if (key === "30d") {
    start.setDate(start.getDate() - 29);
    return { from: start, to: end };
  }
  if (key === "month") {
    start.setDate(1);
    return { from: start, to: end };
  }
  const from = customFrom ? new Date(`${customFrom}T00:00:00`) : start;
  const to = customTo ? new Date(`${customTo}T23:59:59`) : end;
  return { from, to };
}

function dayKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Agrège les événements analytiques d'UN commerce.
 * Aucune donnée personnelle : uniquement des compteurs et des sessions anonymes.
 */
export function computeStats(events, { from, to }) {
  const list = (events || []).filter((e) => {
    const t = new Date(e.created_date).getTime();
    return t >= from.getTime() && t <= to.getTime();
  });

  const count = (fn) => list.filter(fn).length;
  const clicks = list.filter((e) => e.event_type === "click");

  const byTargetMap = {};
  clicks.forEach((e) => {
    const key = e.target || "autre";
    byTargetMap[key] = (byTargetMap[key] || 0) + 1;
  });

  const sessions = new Set(
    list.filter((e) => e.event_type === "page_view" && e.session_key).map((e) => e.session_key)
  );

  const productMap = {};
  list.forEach((e) => {
    if (e.event_type !== "product_view" && e.event_type !== "product_whatsapp") return;
    const id = e.product_id || e.product_name || "—";
    if (!productMap[id]) productMap[id] = { id, name: e.product_name || "Produit", views: 0, whatsapp: 0 };
    if (e.event_type === "product_view") productMap[id].views += 1;
    else productMap[id].whatsapp += 1;
  });

  const days = [];
  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  const last = new Date(to);
  last.setHours(0, 0, 0, 0);
  const spanDays = Math.min(120, Math.round((last - cursor) / 86400000) + 1);
  if (spanDays > 31) cursor.setTime(last.getTime() - 30 * 86400000);
  while (cursor <= last) {
    const key = dayKey(cursor);
    const ofDay = list.filter((e) => dayKey(e.created_date) === key);
    days.push({
      key,
      label: cursor.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
      views: ofDay.filter((e) => e.event_type === "page_view").length,
      scans: ofDay.filter((e) => e.event_type === "scan").length,
      clicks: ofDay.filter((e) => e.event_type === "click").length,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  const byTarget = Object.entries(byTargetMap)
    .map(([key, value]) => ({ key, label: PLATFORM_BY_KEY[key]?.label || key, count: value }))
    .sort((a, b) => b.count - a.count);

  return {
    total: list.length,
    views: count((e) => e.event_type === "page_view"),
    scans: count((e) => e.event_type === "scan"),
    clicks: clicks.length,
    uniqueSessions: sessions.size,
    productViews: count((e) => e.event_type === "product_view"),
    productWhatsapp: count((e) => e.event_type === "product_whatsapp"),
    whatsapp: byTargetMap.whatsapp || 0,
    phone: byTargetMap.phone || 0,
    byTarget,
    byDay: days,
    topProducts: Object.values(productMap).sort((a, b) => b.views + b.whatsapp - (a.views + a.whatsapp)).slice(0, 8),
  };
}

export function monthLabel(date) {
  return new Date(date).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

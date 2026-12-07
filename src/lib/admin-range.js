import { useMemo, useState } from "react";

export const PERIOD_PRESETS = [
  { key: "today", label: "Aujourd'hui" },
  { key: "yesterday", label: "Hier" },
  { key: "7d", label: "7 derniers jours" },
  { key: "30d", label: "30 derniers jours" },
  { key: "month", label: "Ce mois" },
  { key: "prevMonth", label: "Mois précédent" },
  { key: "custom", label: "Personnalisé" },
];

const DAY = 86400000;

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** Bornes de la période choisie. Aucune donnée inventée : uniquement des dates. */
export function periodBounds(key, custom = {}) {
  const now = new Date();
  const today = startOfDay(now);

  if (key === "today") return { from: today, to: endOfDay(now) };
  if (key === "yesterday") {
    const from = new Date(today.getTime() - DAY);
    return { from, to: endOfDay(from) };
  }
  if (key === "7d") return { from: new Date(today.getTime() - 6 * DAY), to: endOfDay(now) };
  if (key === "month") {
    const from = new Date(today);
    from.setDate(1);
    return { from, to: endOfDay(now) };
  }
  if (key === "prevMonth") {
    const firstThisMonth = new Date(today);
    firstThisMonth.setDate(1);
    const from = new Date(firstThisMonth);
    from.setMonth(from.getMonth() - 1);
    const to = new Date(firstThisMonth.getTime() - 1);
    return { from, to: endOfDay(to) };
  }
  if (key === "custom" && custom.from) {
    const from = new Date(`${custom.from}T00:00:00`);
    const to = custom.to ? new Date(`${custom.to}T23:59:59`) : endOfDay(now);
    return { from, to };
  }
  return { from: new Date(today.getTime() - 29 * DAY), to: endOfDay(now) };
}

/** Période précédente de même durée, juste avant la période courante. */
export function previousBounds({ from, to }) {
  const length = to.getTime() - from.getTime();
  const prevTo = new Date(from.getTime() - 1);
  const prevFrom = new Date(prevTo.getTime() - length);
  return { from: prevFrom, to: prevTo };
}

export function rangeLabel({ from, to }) {
  const fmt = (d) => d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
  return `${fmt(from)} → ${fmt(to)}`;
}

export function useAdminPeriod(initial = "30d") {
  const [key, setKey] = useState(initial);
  const [custom, setCustom] = useState({ from: "", to: "" });

  const range = useMemo(() => periodBounds(key, custom), [key, custom.from, custom.to]);
  const prev = useMemo(() => previousBounds(range), [range]);
  const label = useMemo(() => rangeLabel(range), [range]);

  return {
    key,
    setKey,
    custom,
    setCustom,
    range,
    prev,
    label,
    params: {
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      prevFrom: prev.from.toISOString(),
      prevTo: prev.to.toISOString(),
    },
  };
}

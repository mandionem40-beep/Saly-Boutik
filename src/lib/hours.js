export const DAYS = [
  { key: "mon", label: "Lundi", short: "Lun" },
  { key: "tue", label: "Mardi", short: "Mar" },
  { key: "wed", label: "Mercredi", short: "Mer" },
  { key: "thu", label: "Jeudi", short: "Jeu" },
  { key: "fri", label: "Vendredi", short: "Ven" },
  { key: "sat", label: "Samedi", short: "Sam" },
  { key: "sun", label: "Dimanche", short: "Dim" },
];

export const ALWAYS_OPEN_LABEL = "Ouvert 24h/24 – 7j/7";

export const DEFAULT_HOURS = DAYS.map((d) => ({
  day: d.key,
  closed: d.key === "sun",
  ranges: [{ open: "09:00", close: "19:00" }],
  pause: null,
}));

export const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, "0");
  const m = i % 2 ? "30" : "00";
  return `${h}:${m}`;
});

export function timeLabel(value) {
  if (!value) return "—";
  const [h, m] = String(value).split(":");
  return `${h}h${m || "00"}`;
}

export function rangesText(ranges) {
  const list = (ranges || []).filter((r) => r?.open && r?.close);
  if (!list.length) return "Fermé";
  return list.map((r) => `${timeLabel(r.open)} – ${timeLabel(r.close)}`).join(" / ");
}

/** Texte d'une journée : plage principale et pause éventuelle. */
export function dayText(entry) {
  if (!entry || entry.closed) return "Fermé";
  const base = rangesText(entry.ranges);
  if (base === "Fermé") return "Fermé";
  if (entry.pause?.open && entry.pause?.close) {
    return `${base} · pause ${timeLabel(entry.pause.open)} – ${timeLabel(entry.pause.close)}`;
  }
  return base;
}

/** Garantit les 7 jours, dans l'ordre, avec au moins une plage. */
export function normalizeHours(config) {
  const stored = Array.isArray(config) ? config : [];
  return DAYS.map((def) => {
    const found = stored.find((s) => s?.day === def.key);
    const ranges =
      Array.isArray(found?.ranges) && found.ranges.length ? found.ranges.filter((r) => r?.open && r?.close) : [{ open: "09:00", close: "19:00" }];
    const pause = found?.pause?.open && found?.pause?.close ? { open: found.pause.open, close: found.pause.close } : null;
    return {
      day: def.key,
      closed: found ? found.closed === true : false,
      ranges: ranges.length ? ranges : [{ open: "09:00", close: "19:00" }],
      pause,
    };
  });
}

export function dayEntry(config, dayKey) {
  return normalizeHours(config).find((d) => d.day === dayKey);
}

function toMinutes(value) {
  const [h, m] = String(value || "0:0").split(":");
  return Number(h) * 60 + Number(m || 0);
}

/** Jour et minutes courants dans le fuseau du commerce. */
export function nowInZone(timeZone = "Africa/Dakar") {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  const map = { Mon: "mon", Tue: "tue", Wed: "wed", Thu: "thu", Fri: "fri", Sat: "sat", Sun: "sun" };
  const minutes = (Number(get("hour")) % 24) * 60 + Number(get("minute"));
  return { dayKey: map[get("weekday")] || "mon", minutes };
}

function nextOpen(config, fromDayIndex) {
  const hours = normalizeHours(config);
  for (let i = 1; i <= 7; i += 1) {
    const entry = hours[(fromDayIndex + i) % 7];
    if (!entry.closed && entry.ranges?.[0]?.open) {
      return { day: DAYS[(fromDayIndex + i) % 7].label, open: entry.ranges[0].open };
    }
  }
  return null;
}

/**
 * Statut d'ouverture calculé à partir des horaires et du fuseau du commerce.
 * `alwaysOpen` (24h/24, 7j/7) prend le dessus sur les horaires détaillés.
 */
export function openState(config, timeZone = "Africa/Dakar", alwaysOpen = false) {
  if (alwaysOpen === true) {
    return { open: true, always: true, label: ALWAYS_OPEN_LABEL, todayText: ALWAYS_OPEN_LABEL };
  }

  const hours = normalizeHours(config);
  const { dayKey, minutes } = nowInZone(timeZone);
  const index = DAYS.findIndex((d) => d.key === dayKey);
  const today = hours[index];

  if (!today || today.closed) {
    const next = nextOpen(config, index);
    return {
      open: false,
      label: next ? `Fermé · ouvre ${next.day.toLowerCase()} à ${timeLabel(next.open)}` : "Fermé",
      todayText: "Fermé aujourd'hui",
    };
  }

  const ranges = (today.ranges || []).filter((r) => r.open && r.close);
  const current = ranges.find((r) => minutes >= toMinutes(r.open) && minutes < toMinutes(r.close));

  // Pause déjeuner : le commerce est fermé à l'intérieur de sa plage.
  const pause = today.pause;
  if (current && pause?.open && pause?.close) {
    if (minutes >= toMinutes(pause.open) && minutes < toMinutes(pause.close)) {
      return {
        open: false,
        label: `En pause · réouvre à ${timeLabel(pause.close)}`,
        todayText: `Pause de ${timeLabel(pause.open)} à ${timeLabel(pause.close)}`,
      };
    }
  }

  if (current) {
    return {
      open: true,
      label: `Ouvert · ferme à ${timeLabel(current.close)}`,
      todayText: `Ouvert de ${timeLabel(current.open)} à ${timeLabel(current.close)}`,
    };
  }

  const upcoming = ranges.find((r) => minutes < toMinutes(r.open));
  if (upcoming) {
    return { open: false, label: `Fermé · ouvre à ${timeLabel(upcoming.open)}`, todayText: `Aujourd'hui : ${rangesText(ranges)}` };
  }

  const next = nextOpen(config, index);
  return {
    open: false,
    label: next ? `Fermé · ouvre ${next.day.toLowerCase()} à ${timeLabel(next.open)}` : "Fermé",
    todayText: `Aujourd'hui : ${rangesText(ranges)}`,
  };
}

/** Lignes jour par jour pour la page publique. */
export function hoursSummary(config, alwaysOpen = false) {
  if (alwaysOpen === true) {
    return DAYS.map((day) => ({ key: day.key, label: day.label, closed: false, text: "24h/24" }));
  }
  return normalizeHours(config).map((entry, i) => ({ key: entry.day, label: DAYS[i].label, closed: entry.closed, text: dayText(entry) }));
}

export function hasHours(config, alwaysOpen = false) {
  if (alwaysOpen === true) return true;
  const hours = normalizeHours(config);
  return hours.some((h) => !h.closed && (h.ranges || []).some((r) => r?.open && r?.close));
}

import { useEffect, useState } from "react";
import { ChevronDown, Clock } from "lucide-react";
import { hoursSummary, openState } from "@/lib/hours";
import { contrastText } from "@/lib/business-page";

const GREEN = {
  surface: "#F0FDF4",
  border: "#BBF7D0",
  chip: "#DCFCE7",
  ink: "#14532D",
  accent: "#16A34A",
};

/**
 * Carte horaires verte : statut d'ouverture calculé dans le fuseau du commerce,
 * horaires du jour et dépliage de la semaine.
 */
export default function HoursCard({ config, timezone = "Africa/Dakar", theme, alwaysOpen = false }) {
  const [status, setStatus] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const rows = hoursSummary(config, alwaysOpen);

  useEffect(() => {
    const compute = () => setStatus(openState(config, timezone, alwaysOpen));
    compute();
    const timer = setInterval(compute, 60_000);
    return () => clearInterval(timer);
  }, [config, timezone, alwaysOpen]);

  if (!alwaysOpen && !rows.some((r) => !r.closed)) return null;

  return (
    <div
      className="overflow-hidden rounded-2xl shadow-[0_14px_30px_-26px_rgba(22,163,74,0.9)]"
      style={{ background: GREEN.surface, border: `1px solid ${GREEN.border}` }}
    >
      <div className="flex items-center gap-2.5 px-3.5 py-3">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{ background: GREEN.chip, color: GREEN.accent }}
        >
          <Clock className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-bold" style={{ color: GREEN.ink }}>
            {status ? status.todayText : "Horaires d'ouverture"}
          </p>
          <p className="truncate text-[11px]" style={{ color: "#3F6B4F" }}>
            {status ? status.label : "Consultez les horaires"}
          </p>
        </div>
        {status && (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{ background: GREEN.chip, color: GREEN.ink }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: status.open ? GREEN.accent : "#9CA3AF" }}
            />
            {status.open ? "Ouvert" : "Fermé"}
          </span>
        )}
      </div>

      {!alwaysOpen && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-[11px] font-semibold transition-colors"
          style={{ color: GREEN.ink, borderTop: `1px solid ${GREEN.border}` }}
          aria-expanded={expanded}
        >
          {expanded ? "Masquer les horaires" : "Voir tous les horaires"}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}

      {expanded && (
        <ul className="px-3.5 pb-2">
          {rows.map((row) => (
            <li
              key={row.key}
              className="flex items-center justify-between gap-3 py-1.5 text-[12px]"
              style={{ borderTop: "1px solid rgba(22,163,74,0.12)" }}
            >
              <span className="font-medium" style={{ color: GREEN.ink }}>
                {row.label}
              </span>
              <span
                className={row.closed ? "" : "font-semibold"}
                style={{ color: row.closed ? "#7A8F80" : GREEN.accent }}
              >
                {row.text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function OpenBadge({ config, timezone }) {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    setStatus(openState(config, timezone));
  }, [config, timezone]);
  if (!status) return null;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
      style={{ background: status.open ? GREEN.chip : "#F1F2F4", color: status.open ? GREEN.ink : contrastText("#F1F2F4") }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: status.open ? GREEN.accent : "#9CA3AF" }} />
      {status.open ? "Ouvert" : "Fermé"}
    </span>
  );
}

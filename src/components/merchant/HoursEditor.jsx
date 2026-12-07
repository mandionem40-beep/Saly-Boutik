import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DAYS, TIME_OPTIONS, dayText, normalizeHours, openState, timeLabel } from "@/lib/hours";
import { Switch } from "@/components/ui/switch";
import { updateMyBusiness } from "@/lib/server-fns";

const selectClass =
  "min-h-10 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[12.5px] font-medium text-[#111] outline-none focus:border-[#E5242A]";

/**
 * Horaires du commerce : 7 jours, ouverture/fermeture, pause facultative et
 * option « Toujours ouvert ». Enregistrement automatique après chaque change.
 */
export default function HoursEditor({ business, onSaved }) {
  const save = useServerFn(updateMyBusiness);
  const [alwaysOpen, setAlwaysOpen] = useState(business?.always_open === true);
  const [hours, setHours] = useState(() => normalizeHours(business?.hours_config));
  const [state, setState] = useState("idle");
  const timer = useRef(null);
  const mounted = useRef(false);
  const timezone = business?.timezone || "Africa/Dakar";
  const preview = openState(hours, timezone, alwaysOpen);

  // Enregistrement automatique, une fois les modifications terminées.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    setState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        await save({ data: { patch: { hours_config: hours, always_open: alwaysOpen } } });
        setState("saved");
        await onSaved?.();
      } catch (err) {
        setState("idle");
        toast.error(err?.message || "Enregistrement impossible");
      }
    }, 700);
    return () => clearTimeout(timer.current);
  }, [hours, alwaysOpen]);

  const patchDay = (dayKey, patch) =>
    setHours((prev) => prev.map((entry) => (entry.day === dayKey ? { ...entry, ...patch } : entry)));

  const setRange = (dayKey, patch) =>
    setHours((prev) =>
      prev.map((entry) =>
        entry.day === dayKey
          ? {
              ...entry,
              ranges: [
                { ...(entry.ranges[0] || { open: "09:00", close: "19:00" }), ...patch },
                ...entry.ranges.slice(1),
              ],
            }
          : entry
      )
    );

  const copyToAll = (dayKey) =>
    setHours((prev) => {
      const source = prev.find((entry) => entry.day === dayKey);
      return prev.map((entry) =>
        entry.day === dayKey
          ? entry
          : {
              day: entry.day,
              closed: source.closed,
              ranges: source.ranges.map((range) => ({ ...range })),
              pause: source.pause ? { ...source.pause } : null,
            }
      );
    });

  const timeSelect = (value, onChange, label) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass} aria-label={label}>
      {TIME_OPTIONS.map((time) => (
        <option key={time} value={time}>
          {timeLabel(time)}
        </option>
      ))}
    </select>
  );

  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold text-[#111]">Horaires d'ouverture</p>
          <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
            Votre page publique indique automatiquement si vous êtes ouvert.
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 text-[10.5px] font-semibold text-muted-foreground">
          {state === "saving" && <Loader2 className="h-3 w-3 animate-spin" />}
          {state === "saved" && <Check className="h-3 w-3 text-[#166534]" />}
          {state === "saving" ? "Enregistrement" : state === "saved" ? "Enregistré" : ""}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#FDECEC] px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-[12.5px] font-bold text-[#991B1B]">Toujours ouvert — 24h/24, 7j/7</p>
          <p className="text-[10.5px] text-[#991B1B]/80">Les horaires détaillés ne sont plus pris en compte.</p>
        </div>
        <Switch checked={alwaysOpen} onCheckedChange={setAlwaysOpen} aria-label="Toujours ouvert" />
      </div>

      {alwaysOpen ? (
        <p className="mt-3 rounded-lg bg-[#F0FDF4] px-3 py-2 text-[12px] font-semibold text-[#166534]">
          Votre page affiche « Ouvert 24h/24 – 7j/7 ».
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {hours.map((entry, index) => {
            const day = DAYS[index];
            return (
              <li key={entry.day} className="rounded-xl border border-[#E5E7EB] p-2.5">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={!entry.closed}
                    onCheckedChange={(value) => patchDay(entry.day, { closed: !value })}
                    aria-label={`${day.label} ouvert`}
                  />
                  <span className="flex-1 text-[13px] font-semibold text-[#111]">{day.label}</span>
                  {entry.closed ? (
                    <span className="rounded-full bg-[#F1F2F4] px-2 py-0.5 text-[10px] font-bold text-[#4A4A4A]">
                      Fermé
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => copyToAll(entry.day)}
                      className="inline-flex min-h-7 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[10px] font-semibold text-[#111]"
                    >
                      <Copy className="h-3 w-3" /> Copier partout
                    </button>
                  )}
                </div>

                {!entry.closed && (
                  <div className="mt-2 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {timeSelect(entry.ranges[0]?.open || "09:00", (v) => setRange(entry.day, { open: v }), `Ouverture ${day.label}`)}
                      <span className="text-[11px] text-muted-foreground">à</span>
                      {timeSelect(entry.ranges[0]?.close || "19:00", (v) => setRange(entry.day, { close: v }), `Fermeture ${day.label}`)}
                      <button
                        type="button"
                        onClick={() =>
                          patchDay(entry.day, { pause: entry.pause ? null : { open: "13:00", close: "15:00" } })
                        }
                        className="text-[10.5px] font-semibold text-[#E5242A]"
                      >
                        {entry.pause ? "Retirer la pause" : "+ Pause"}
                      </button>
                    </div>

                    {entry.pause && (
                      <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#F8F9FA] px-2 py-1.5">
                        <span className="text-[10.5px] font-semibold text-[#4A4A4A]">Pause</span>
                        {timeSelect(entry.pause.open, (v) => patchDay(entry.day, { pause: { ...entry.pause, open: v } }), `Début de pause ${day.label}`)}
                        <span className="text-[11px] text-muted-foreground">à</span>
                        {timeSelect(entry.pause.close, (v) => patchDay(entry.day, { pause: { ...entry.pause, close: v } }), `Fin de pause ${day.label}`)}
                      </div>
                    )}

                    <p className="text-[10.5px] text-muted-foreground">{dayText(entry)}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3 rounded-lg bg-[#F8F9FA] px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
        <span className="font-semibold text-[#111]">Aperçu sur votre page : </span>
        {preview.todayText} · {preview.label}
        <span className="block text-[10px]">Fuseau horaire : {timezone}</span>
      </div>
    </section>
  );
}

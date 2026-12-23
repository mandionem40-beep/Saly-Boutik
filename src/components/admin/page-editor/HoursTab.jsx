import { useEffect, useState } from "react";
import { CalendarClock, Copy, Sparkles } from "lucide-react";
import { DAYS, TIME_OPTIONS, normalizeHours, openState, rangesText, timeLabel } from "@/lib/hours";

const selectClass =
  "min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[12px] font-medium text-[#111] outline-none focus:border-[#E5242A]";

function TimeSelect({ value, onChange, label }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass} aria-label={label}>
      {TIME_OPTIONS.map((time) => (
        <option key={time} value={time}>
          {timeLabel(time)}
        </option>
      ))}
    </select>
  );
}

export default function HoursTab({ config, onChange }) {
  const hours = normalizeHours(config.hours_config);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    setStatus(openState(hours, config.timezone));
  }, [JSON.stringify(hours), config.timezone]);

  const commit = (next) => onChange({ ...config, hours_config: next });
  const updateDay = (dayKey, patch) => commit(hours.map((entry) => (entry.day === dayKey ? { ...entry, ...patch } : entry)));

  const updateRange = (dayKey, rangeIndex, patch) =>
    commit(
      hours.map((entry) =>
        entry.day === dayKey
          ? { ...entry, ranges: entry.ranges.map((range, i) => (i === rangeIndex ? { ...range, ...patch } : range)) }
          : entry
      )
    );

  const addRange = (dayKey) =>
    commit(
      hours.map((entry) =>
        entry.day === dayKey && entry.ranges.length < 2
          ? { ...entry, ranges: [...entry.ranges, { open: "15:00", close: "19:00" }] }
          : entry
      )
    );

  const removeRange = (dayKey, rangeIndex) =>
    commit(
      hours.map((entry) =>
        entry.day === dayKey && entry.ranges.length > 1 ? { ...entry, ranges: entry.ranges.filter((_, i) => i !== rangeIndex) } : entry
      )
    );

  const monday = hours.find((h) => h.day === "mon");

  return (
    <div className="space-y-3">
      <div>
        <p className="text-[13px] font-bold text-[#111]">Quels jours votre commerce est-il ouvert ?</p>
        <p className="text-[11px] text-muted-foreground">
          Cochez les jours, puis choisissez les heures d'ouverture et de fermeture. Fuseau : {config.timezone || "Africa/Dakar"}.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() =>
            commit(
              hours.map((entry) => ({
                ...entry,
                closed: false,
                ranges: entry.ranges.length ? entry.ranges : [{ open: "09:00", close: "19:00" }],
              }))
            )
          }
          className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#111] px-2.5 text-[11px] font-semibold text-white"
        >
          <Sparkles className="h-3 w-3" /> Ouvert tous les jours
        </button>
        <button
          type="button"
          onClick={() => updateDay("sun", { closed: true })}
          className="btn-glass inline-flex min-h-8 items-center rounded-full border border-[#E5E7EB] px-2.5 text-[11px] font-semibold text-[#111]"
        >
          Fermé le dimanche
        </button>
        <button
          type="button"
          onClick={() =>
            commit(
              hours.map((entry) =>
                entry.day === "mon" ? entry : { ...entry, closed: monday.closed, ranges: monday.ranges.map((r) => ({ ...r })) }
              )
            )
          }
          className="btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2.5 text-[11px] font-semibold text-[#111]"
        >
          <Copy className="h-3 w-3" /> Copier le lundi partout
        </button>
      </div>

      <ul className="space-y-2">
        {hours.map((entry, index) => {
          const day = DAYS[index];
          return (
            <li key={entry.day} className="rounded-xl border border-[#E5E7EB] p-2.5">
              <div className="flex items-center gap-2">
                <label className="flex flex-1 items-center gap-2 text-[13px] font-semibold text-[#111]">
                  <input
                    type="checkbox"
                    checked={!entry.closed}
                    onChange={(e) => updateDay(entry.day, { closed: !e.target.checked })}
                    className="h-4 w-4 accent-[#E5242A]"
                  />
                  {day.label}
                </label>
                {entry.closed ? (
                  <span className="rounded-full bg-[#F1F2F4] px-2 py-0.5 text-[10px] font-bold text-[#4A4A4A]">Fermé</span>
                ) : (
                  <span className="text-[11px] font-semibold text-[#128C7E]">{rangesText(entry.ranges)}</span>
                )}
              </div>

              {!entry.closed && (
                <div className="mt-2 space-y-2 pl-6">
                  {entry.ranges.map((range, rangeIndex) => (
                    <div key={rangeIndex} className="flex flex-wrap items-center gap-1.5">
                      <TimeSelect
                        value={range.open}
                        onChange={(v) => updateRange(entry.day, rangeIndex, { open: v })}
                        label={`Ouverture ${day.label}`}
                      />
                      <span className="text-[11px] text-muted-foreground">à</span>
                      <TimeSelect
                        value={range.close}
                        onChange={(v) => updateRange(entry.day, rangeIndex, { close: v })}
                        label={`Fermeture ${day.label}`}
                      />
                      {entry.ranges.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRange(entry.day, rangeIndex)}
                          className="text-[10.5px] font-semibold text-[#991B1B]"
                        >
                          Retirer
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="flex flex-wrap items-center gap-3">
                    {entry.ranges.length < 2 && (
                      <button type="button" onClick={() => addRange(entry.day)} className="text-[10.5px] font-semibold text-[#E5242A]">
                        + Ajouter une deuxième plage horaire
                      </button>
                    )}
                    <label className="flex items-center gap-1.5 text-[10.5px] font-medium text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={entry.closed}
                        onChange={(e) => updateDay(entry.day, { closed: e.target.checked })}
                        className="h-3.5 w-3.5 accent-[#E5242A]"
                      />
                      Fermé exceptionnellement
                    </label>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex items-start gap-2 rounded-lg bg-[#F8F9FA] p-3">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
        <div className="text-[11.5px] leading-relaxed">
          <p className="font-semibold text-[#111]">Aperçu automatique</p>
          <p className="text-muted-foreground">{status ? `${status.todayText} · ${status.label}` : "Calcul des horaires…"}</p>
        </div>
      </div>
    </div>
  );
}

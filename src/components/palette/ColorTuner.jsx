import { RotateCcw } from "lucide-react";

const FIELDS = [
  ["primary", "Principale"],
  ["secondary", "Secondaire"],
  ["accent", "Accentuation"],
  ["background", "Fond"],
  ["text", "Textes"],
  ["button_color", "Boutons"],
];

/** Réglage manuel des six couleurs du thème, sans quitter la palette choisie. */
export default function ColorTuner({ theme, onChange, onReset, canReset = true }) {
  return (
    <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#FAFBFC] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Personnaliser les couleurs</p>
        {canReset ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2 py-1 text-[10.5px] font-semibold text-[#111]"
          >
            <RotateCcw className="h-3 w-3" /> Revenir à la palette
          </button>
        ) : null}
      </div>

      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {FIELDS.map(([key, label]) => (
          <div key={key} className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white p-1.5">
            <input
              type="color"
              value={theme?.[key] || "#111111"}
              onChange={(e) => onChange({ [key]: e.target.value })}
              aria-label={label}
              className="h-8 w-9 shrink-0 cursor-pointer rounded border border-[#E5E7EB] bg-white"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
              <input
                value={theme?.[key] || ""}
                onChange={(e) => onChange({ [key]: e.target.value })}
                className="w-full bg-transparent text-[11.5px] font-semibold uppercase text-[#111] outline-none"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { PERIOD_PRESETS } from "@/lib/admin-range";
import { cn } from "@/lib/utils";

export default function PeriodFilter({ period, className }) {
  const { key, setKey, custom, setCustom, label } = period;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white p-1">
        {PERIOD_PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => setKey(preset.key)}
            className={cn(
              "min-h-8 shrink-0 rounded-md px-2.5 text-[12px] font-semibold transition-colors",
              key === preset.key ? "bg-[#111] text-white" : "text-[#4A4A4A] hover:bg-[#F8F9FA]"
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>
      {key === "custom" && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={custom.from}
            onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))}
            className="min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[12px] text-[#111]"
            aria-label="Début de la période"
          />
          <span className="text-[12px] text-muted-foreground">→</span>
          <input
            type="date"
            value={custom.to}
            onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
            className="min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[12px] text-[#111]"
            aria-label="Fin de la période"
          />
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">Période analysée : {label}</p>
    </div>
  );
}

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import PalettePreview from "./PalettePreview";

/** Carte de palette : aperçu de la boutique, couleurs réelles et sélection. */
export default function PaletteCard({ palette, business, active, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(palette)}
      aria-pressed={active}
      className={cn(
        "overflow-hidden rounded-xl border bg-white text-left transition-colors",
        active ? "border-[#E5242A] ring-2 ring-[#E5242A]/15" : "border-[#E5E7EB] hover:border-[#111]/25"
      )}
    >
      <PalettePreview palette={palette} business={business} className="m-1.5" />

      <div className="flex items-center gap-1 px-2">
        {palette.swatches.map((color, index) => (
          <span
            key={`${color}-${index}`}
            className="h-3 flex-1 rounded-full border border-black/5"
            style={{ background: color }}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-1 px-2 py-1.5">
        <span className="truncate text-[11px] font-bold text-[#111]">{palette.label}</span>
        {active ? (
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#E5242A] text-white">
            <Check className="h-2.5 w-2.5" />
          </span>
        ) : (
          <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">Choisir</span>
        )}
      </div>
    </button>
  );
}

import { useMemo, useState } from "react";
import { Loader2, Pipette, Sparkles } from "lucide-react";
import { MAX_OPTIONS, parseValues } from "@/lib/variants";
import { namedColors, suggestVariants } from "@/lib/variant-suggest";
import { colorsFromImages } from "@/lib/palette-from-image";

const sameName = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/** Ajoute les options proposées sans écraser ce que le commerçant a déjà saisi. */
function mergeOptions(current, incoming) {
  const next = current.map((option) => ({ ...option, values: [...(option.values || [])] }));
  incoming.forEach((option) => {
    const existing = next.find((o) => sameName(o.name, option.name));
    if (existing) {
      const known = new Set(existing.values.map((v) => v.label.toLowerCase()));
      existing.values.push(...option.values.filter((v) => !known.has(v.label.toLowerCase())));
    } else if (next.length < MAX_OPTIONS) {
      next.push({ name: option.name, type: option.type, values: option.values });
    }
  });
  return next;
}

/**
 * Suggestions intelligentes, comme les palettes de couleurs : à partir du nom,
 * de la catégorie et de la photo du produit, on propose les tailles, pointures,
 * capacités ou contenances adaptées, et les couleurs visibles sur la photo.
 */
export default function SmartSuggestions({ context, options, setOptions, onApplied }) {
  const kits = useMemo(() => suggestVariants(context || {}), [context]);
  const [reading, setReading] = useState(false);
  const [photoColors, setPhotoColors] = useState(null);

  const apply = (incoming) => {
    setOptions(mergeOptions(options, incoming));
    onApplied?.();
  };

  const readPhoto = async () => {
    if (!context?.image) return;
    setReading(true);
    try {
      const names = namedColors(await colorsFromImages([context.image], 5));
      setPhotoColors(names);
    } catch {
      setPhotoColors([]);
    } finally {
      setReading(false);
    }
  };

  if (!kits.length && !context?.image) return null;

  return (
    <div className="rounded-xl border border-[#F5D0D2] bg-gradient-to-br from-[#FFF5F5] to-white p-2.5">
      <p className="flex items-center gap-1.5 text-[12px] font-extrabold text-[#111]">
        <Sparkles className="h-3.5 w-3.5 text-[#E5242A]" /> Suggestions intelligentes
      </p>

      {kits.length > 0 && (
        <div className="mt-2 space-y-1.5">
          {kits.map((kit) => (
            <button
              key={kit.key}
              type="button"
              onClick={() => apply(kit.options)}
              className="w-full rounded-lg border border-[#E5E7EB] bg-white p-2 text-left transition hover:border-[#E5242A]"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-[#111]">{kit.label}</span>
                <span className="shrink-0 rounded-full bg-[#E5242A] px-2 py-0.5 text-[10px] font-bold text-white">Ajouter</span>
              </span>
              <span className="mt-1 flex flex-wrap gap-1">
                {kit.options.map((option) => (
                  <span key={option.name} className="text-[10.5px] text-muted-foreground">
                    <b className="text-[#111]">{option.name}</b> : {option.values.map((v) => v.label).join(", ")}
                  </span>
                ))}
              </span>
              {kit.reason && <span className="mt-0.5 block text-[10px] text-[#8A8F98]">{kit.reason}</span>}
            </button>
          ))}
        </div>
      )}

      {context?.image && (
        <div className="mt-2">
          {photoColors === null ? (
            <button
              type="button"
              onClick={readPhoto}
              disabled={reading}
              className="btn-glass inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] px-2.5 text-[11.5px] font-bold text-[#111] disabled:opacity-60"
            >
              {reading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Pipette className="h-3.5 w-3.5 text-[#E5242A]" />}
              Lire les couleurs sur la photo
            </button>
          ) : photoColors.length ? (
            <button
              type="button"
              onClick={() => apply([{ name: "Couleur", type: "color", values: parseValues(photoColors.join(","), "color") }])}
              className="w-full rounded-lg border border-[#E5E7EB] bg-white p-2 text-left hover:border-[#E5242A]"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-[#111]">Couleurs vues sur la photo</span>
                <span className="shrink-0 rounded-full bg-[#E5242A] px-2 py-0.5 text-[10px] font-bold text-white">Ajouter</span>
              </span>
              <span className="mt-1 flex flex-wrap gap-1">
                {parseValues(photoColors.join(","), "color").map((value) => (
                  <span key={value.label} className="inline-flex items-center gap-1 rounded-full bg-[#F4F5F6] px-2 py-0.5 text-[10.5px] font-semibold text-[#111]">
                    <span className="h-2.5 w-2.5 rounded-full border border-black/10" style={{ background: value.hex }} />
                    {value.label}
                  </span>
                ))}
              </span>
            </button>
          ) : (
            <p className="text-[11px] text-muted-foreground">Aucune couleur nette trouvée sur la photo.</p>
          )}
        </div>
      )}
    </div>
  );
}

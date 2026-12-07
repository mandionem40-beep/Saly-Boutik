import { Check } from "lucide-react";
import { valueSelectable } from "@/lib/variants";

/**
 * Sélecteurs d'options de la fiche produit : pastilles de couleurs, tailles, etc.
 * Chaque pastille garde exactement la même taille à la sélection (l'anneau est
 * dessiné à l'extérieur) : la page ne se décale jamais quand on choisit.
 */
export default function ProductOptions({
  product,
  theme,
  selection,
  onSelect,
  customization,
  onCustomization,
}) {
  const options = (product?.variant_options || []).filter((option) => option.values?.length);
  const combinations = product?.variant_combinations || [];
  const custom = product?.customization;

  if (!options.length && !custom?.enabled) return null;

  return (
    <div className="mt-3 space-y-3">
      {options.map((option) => {
        const selected = selection?.[option.name] || "";
        return (
          <div key={option.name}>
            <div className="flex h-4 items-center justify-between gap-2">
              <p className="min-w-0 truncate text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                {option.name}
              </p>
              <p
                className="max-w-[55%] shrink-0 truncate text-right text-[11px] font-semibold"
                style={{ color: selected ? theme.text : theme.primary }}
              >
                {selected || "À choisir"}
              </p>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {option.values.map((value) => {
                const isSelected = selected === value.label;
                const selectable = valueSelectable({
                  options,
                  combinations,
                  selection,
                  optionName: option.name,
                  label: value.label,
                });

                if (option.type === "color") {
                  return (
                    <button
                      key={value.label}
                      type="button"
                      disabled={!selectable}
                      onClick={() => onSelect(option.name, value.label)}
                      aria-label={value.label}
                      aria-pressed={isSelected}
                      title={value.label}
                      className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                        selectable ? "" : "cursor-not-allowed"
                      }`}
                      style={{
                        background: value.hex || "#C0C4CC",
                        borderColor: isSelected ? theme.primary : "rgba(0,0,0,0.12)",
                        opacity: selectable ? 1 : 0.35,
                        boxShadow: isSelected ? `0 0 0 2px ${theme.background}, 0 0 0 3.5px ${theme.primary}` : "none",
                      }}
                    >
                      {isSelected && <Check className="h-4 w-4 drop-shadow" style={{ color: "#FFFFFF" }} strokeWidth={3} />}
                      {!selectable && <span className="absolute inset-0 rounded-full bg-white/50" />}
                    </button>
                  );
                }

                return (
                  <button
                    key={value.label}
                    type="button"
                    disabled={!selectable}
                    onClick={() => onSelect(option.name, value.label)}
                    aria-pressed={isSelected}
                    className={`min-h-9 max-w-full truncate rounded-xl border px-3 text-[12.5px] font-semibold ${
                      selectable ? "" : "cursor-not-allowed line-through opacity-45"
                    }`}
                    style={{
                      borderColor: isSelected ? theme.primary : "rgba(0,0,0,0.12)",
                      background: isSelected ? `${theme.primary}12` : "#FFFFFF",
                      color: isSelected ? theme.primary : theme.text,
                      boxShadow: isSelected ? `inset 0 0 0 1px ${theme.primary}` : "none",
                    }}
                  >
                    {value.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {custom?.enabled && (
        <div>
          <p className="h-4 truncate text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
            {custom.label || "Personnalisation"}
            {custom.required ? " · obligatoire" : ""}
          </p>
          <textarea
            value={customization}
            onChange={(e) => onCustomization(e.target.value.slice(0, 300))}
            rows={2}
            placeholder="Précise ta demande (texte, couleur, dimensions…)"
            className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-base outline-none sm:text-[12.5px]"
            style={{ borderColor: "rgba(0,0,0,0.12)", color: theme.text }}
          />
        </div>
      )}
    </div>
  );
}

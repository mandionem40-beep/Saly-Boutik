import { useState } from "react";
import { ArrowRight, Check, Plus, Trash2 } from "lucide-react";
import { COLOR_PRESETS, SIZE_PRESETS, VARIANT_STATUSES, parseValues } from "@/lib/variants";
import { suggestValuesFor } from "@/lib/variant-suggest";

/** Étape 2 : saisie rapide des valeurs, disponibilité par valeur. */
export default function ValuesStep({ context, options, setOptions, onContinue }) {
  const [drafts, setDrafts] = useState({});

  const update = (index, patch) => setOptions(options.map((option, i) => (i === index ? { ...option, ...patch } : option)));

  const addValues = (index, values) => {
    const option = options[index];
    const known = new Set((option.values || []).map((value) => value.label.toLowerCase()));
    const fresh = values.filter((value) => !known.has(value.label.toLowerCase()));
    if (!fresh.length) return;
    update(index, { values: [...(option.values || []), ...fresh] });
  };

  const setValue = (optionIndex, valueIndex, patch) => {
    const option = options[optionIndex];
    update(optionIndex, {
      values: option.values.map((value, i) => (i === valueIndex ? { ...value, ...patch } : value)),
    });
  };

  const removeValue = (optionIndex, valueIndex) => {
    const option = options[optionIndex];
    update(optionIndex, { values: option.values.filter((_, i) => i !== valueIndex) });
  };

  const commitDraft = (index, type) => {
    addValues(index, parseValues(drafts[index], type));
    setDrafts((prev) => ({ ...prev, [index]: "" }));
  };

  if (!options.length) {
    return (
      <p className="rounded-lg bg-white px-3 py-6 text-center text-[12px] text-muted-foreground">
        Ajoute d'abord une option à l'étape 1.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {options.map((option, index) => (
        <div key={`${option.name}-${index}`} className="rounded-xl border border-[#E5E7EB] bg-white p-2">
          <p className="text-[12px] font-bold text-[#111]">{option.name || "Option"}</p>

          {option.type === "color" && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {COLOR_PRESETS.map((color) => {
                const used = (option.values || []).some((value) => value.label.toLowerCase() === color.name.toLowerCase());
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => addValues(index, parseValues(color.name, "color"))}
                    title={color.name}
                    aria-label={color.name}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border border-black/10 ${
                      used ? "ring-2 ring-[#E5242A]" : ""
                    }`}
                    style={{ background: color.hex }}
                  >
                    {used && <Check className="h-3 w-3 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
          )}

          {option.type !== "color" &&
            (() => {
              const known = new Set((option.values || []).map((v) => v.label.toLowerCase()));
              const ideas = suggestValuesFor(option.name, context || {}).filter((v) => !known.has(v.label.toLowerCase()));
              if (!ideas.length) return null;
              return (
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <span className="text-[10.5px] font-semibold text-muted-foreground">Suggestions :</span>
                  {ideas.map((idea) => (
                    <button
                      key={idea.label}
                      type="button"
                      onClick={() => addValues(index, [idea])}
                      className="rounded-full border border-dashed border-[#E5242A]/50 bg-[#FFF5F5] px-2 py-0.5 text-[11px] font-bold text-[#E5242A]"
                    >
                      + {idea.label}
                    </button>
                  ))}
                  {ideas.length > 1 && (
                    <button
                      type="button"
                      onClick={() => addValues(index, ideas)}
                      className="rounded-full bg-[#E5242A] px-2 py-0.5 text-[11px] font-bold text-white"
                    >
                      Tout ajouter
                    </button>
                  )}
                </div>
              );
            })()}

          {option.type === "size" && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {SIZE_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => addValues(index, parseValues(preset.values.join(", ")))}
                  className="rounded-full bg-[#F4F5F6] px-2.5 py-1 text-[11px] font-bold text-[#111]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          <div className="mt-1.5 flex items-center gap-1.5">
            <input
              value={drafts[index] || ""}
              onChange={(e) => setDrafts((prev) => ({ ...prev, [index]: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                commitDraft(index, option.type);
              }}
              placeholder={option.type === "color" ? "Rose, Marron, Doré…" : option.type === "size" ? "38, 39, 40…" : "128 Go, 256 Go…"}
              className="min-h-9 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] px-2 text-[12.5px] outline-none focus:border-[#E5242A]"
            />
            <button
              type="button"
              onClick={() => commitDraft(index, option.type)}
              aria-label="Ajouter les valeurs"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E5242A] text-white"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <ul className="mt-1.5 space-y-1">
            {(option.values || []).map((value, valueIndex) => (
              <li key={`${value.label}-${valueIndex}`} className="rounded-lg border border-[#F1F2F4] bg-white p-1">
                <div className="flex items-center gap-1.5">
                  {option.type === "color" && (
                    <input
                      type="color"
                      value={value.hex || "#C0C4CC"}
                      onChange={(e) => setValue(index, valueIndex, { hex: e.target.value })}
                      aria-label={`Couleur ${value.label}`}
                      className="h-8 w-8 shrink-0 cursor-pointer rounded-full border border-[#E5E7EB] bg-white p-0.5"
                    />
                  )}
                  <input
                    value={value.label}
                    onChange={(e) => setValue(index, valueIndex, { label: e.target.value })}
                    className="min-h-8 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] px-2 text-[12.5px] outline-none focus:border-[#E5242A]"
                  />
                  <button
                    type="button"
                    onClick={() => removeValue(index, valueIndex)}
                    aria-label={`Supprimer ${value.label}`}
                    className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-[#E5242A] hover:bg-[#FDECEC]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <select
                  value={value.status || "in_stock"}
                  onChange={(e) => setValue(index, valueIndex, { status: e.target.value })}
                  aria-label={`Disponibilité de ${value.label}`}
                  className="mt-1 min-h-8 w-full rounded-lg border border-[#E5E7EB] bg-white px-2 text-[11px] outline-none"
                >
                  {VARIANT_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </li>
            ))}
            {!option.values?.length && (
              <li className="rounded-lg bg-[#FAFBFC] px-2 py-2 text-[11px] text-muted-foreground">
                Saisis plusieurs valeurs séparées par des virgules.
              </li>
            )}
          </ul>
        </div>
      ))}

      <button
        type="button"
        onClick={onContinue}
        className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#111] text-[12.5px] font-bold text-white"
      >
        Prix et disponibilités <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

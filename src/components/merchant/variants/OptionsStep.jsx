import { Palette, Plus, Ruler, Trash2, Type } from "lucide-react";
import { MAX_OPTIONS, OPTION_NAME_PRESETS, OPTION_TYPES } from "@/lib/variants";
import SmartSuggestions from "./SmartSuggestions";

const ADD_BUTTONS = [
  { type: "color", name: "Couleur", label: "Couleurs", icon: Palette },
  { type: "size", name: "Taille", label: "Tailles", icon: Ruler },
  { type: "text", name: "Modèle", label: "Autre option", icon: Type },
];

/** Étape 1 : choisir les options du produit (couleurs, tailles, autre). */
export default function OptionsStep({ context, options, setOptions, customization, setCustomization, onContinue }) {
  const addOption = (type, name) => {
    if (options.length >= MAX_OPTIONS) return;
    setOptions([...options, { name, type, values: [] }]);
  };

  const rename = (index, name) => setOptions(options.map((option, i) => (i === index ? { ...option, name } : option)));

  const remove = (index) => setOptions(options.filter((_, i) => i !== index));

  return (
    <div className="space-y-2.5">
      <SmartSuggestions context={context} options={options} setOptions={setOptions} />

      <p className="text-[11.5px] leading-snug text-muted-foreground">
        Ou choisis toi-même les options de ce produit. Tu pourras ajuster les valeurs juste après.
      </p>

      <div className="grid grid-cols-3 gap-1.5">
        {ADD_BUTTONS.map(({ type, name, label, icon: Icon }) => (
          <button
            key={type}
            type="button"
            disabled={options.length >= MAX_OPTIONS}
            onClick={() => addOption(type, name)}
            className="flex flex-col items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white py-2 text-[10.5px] font-bold text-[#111] disabled:opacity-40"
          >
            <Icon className="h-4 w-4 text-[#E5242A]" />
            {label}
          </button>
        ))}
      </div>

      {options.map((option, index) => (
        <div key={`${option.name}-${index}`} className="rounded-xl border border-[#E5E7EB] bg-white p-2">
          <div className="flex items-center gap-1.5">
            <input
              value={option.name}
              onChange={(e) => rename(index, e.target.value)}
              list="variant-option-names"
              placeholder="Nom de l'option"
              className="min-h-9 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] px-2 text-[13px] font-semibold outline-none focus:border-[#E5242A]"
            />
            <select
              value={option.type}
              onChange={(e) => setOptions(options.map((o, i) => (i === index ? { ...o, type: e.target.value } : o)))}
              className="min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-1.5 text-[11.5px] outline-none"
            >
              {OPTION_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => remove(index)}
              aria-label="Supprimer l'option"
              className="flex h-9 w-8 items-center justify-center rounded-lg text-[#E5242A] hover:bg-[#FDECEC]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1 text-[10.5px] text-muted-foreground">
            {option.values?.length
              ? `${option.values.length} valeur${option.values.length > 1 ? "s" : ""}`
              : "Aucune valeur pour l'instant"}
          </p>
        </div>
      ))}

      <datalist id="variant-option-names">
        {OPTION_NAME_PRESETS.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-2">
        <label className="flex items-center gap-2 text-[12px] font-semibold text-[#111]">
          <input
            type="checkbox"
            checked={customization?.enabled === true}
            onChange={(e) => setCustomization({ enabled: e.target.checked })}
            className="h-4 w-4 accent-[#E5242A]"
          />
          Personnalisation libre du client
        </label>
        {customization?.enabled && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <input
              value={customization.label || ""}
              onChange={(e) => setCustomization({ label: e.target.value })}
              placeholder="Ex. Texte à graver, dimensions…"
              className="min-h-9 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] px-2 text-[12.5px] outline-none focus:border-[#E5242A]"
            />
            <label className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#111]">
              <input
                type="checkbox"
                checked={customization.required === true}
                onChange={(e) => setCustomization({ required: e.target.checked })}
                className="h-3.5 w-3.5 accent-[#E5242A]"
              />
              Obligatoire
            </label>
          </div>
        )}
      </div>

      {options.length > 0 && (
        <button
          type="button"
          onClick={onContinue}
          className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#111] text-[12.5px] font-bold text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Saisir les valeurs
        </button>
      )}
    </div>
  );
}

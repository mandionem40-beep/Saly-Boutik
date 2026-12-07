import { useState } from "react";
import { cn } from "@/lib/utils";
import { syncCombinations } from "@/lib/variants";
import OptionsStep from "./OptionsStep";
import ValuesStep from "./ValuesStep";
import CombinationsStep from "./CombinationsStep";
import VariantsPreview from "./VariantsPreview";

const STEPS = [
  { key: "options", label: "1 · Options" },
  { key: "values", label: "2 · Valeurs" },
  { key: "combos", label: "3 · Prix & dispo" },
];

/**
 * Gestion des variantes en trois étapes simples : options, valeurs, puis
 * prix et disponibilités. Les combinaisons sont générées automatiquement.
 */
export default function VariantsEditor({ value, onChange, context }) {
  const [step, setStep] = useState("options");
  const options = value?.options || [];
  const combinations = value?.combinations || [];
  const customization = value?.customization || { enabled: false, label: "Personnalisation", required: false };

  const setOptions = (next) => onChange({ ...value, options: next, combinations: syncCombinations(next, combinations) });
  const setCombinations = (next) => onChange({ ...value, combinations: next });
  const setCustomization = (patch) => onChange({ ...value, customization: { ...customization, ...patch } });

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFBFC] p-2.5">
      <div className="flex gap-1 overflow-x-auto no-scrollbar">
        {STEPS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setStep(item.key)}
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1.5 text-[11px] font-bold transition-colors",
              step === item.key ? "bg-[#E5242A] text-white" : "bg-white text-[#111] ring-1 ring-[#E5E7EB]"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-2.5 min-h-[132px]">
        {step === "options" && (
          <OptionsStep
            context={context}
            options={options}
            setOptions={setOptions}
            customization={customization}
            setCustomization={setCustomization}
            onContinue={() => setStep("values")}
          />
        )}
        {step === "values" && (
          <ValuesStep context={context} options={options} setOptions={setOptions} onContinue={() => setStep("combos")} />
        )}
        {step === "combos" && (
          <CombinationsStep options={options} combinations={combinations} setCombinations={setCombinations} />
        )}
      </div>

      {options.length > 0 && <VariantsPreview options={options} combinations={combinations} />}
    </div>
  );
}

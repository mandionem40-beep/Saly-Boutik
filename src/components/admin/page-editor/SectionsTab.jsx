import { ArrowDown, ArrowUp } from "lucide-react";
import DragRow from "./DragRow";
import { cn } from "@/lib/utils";

const TITLE_KEYS = ["links", "categories", "nouveautes", "catalogue", "promotions", "about", "location", "hours", "infos"];

export default function SectionsTab({ config, onChange }) {
  const sections = config.sections || [];

  const setSections = (next) => onChange({ ...config, sections: next.map((s, i) => ({ ...s, order: i })) });
  const update = (index, patch) => setSections(sections.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    setSections(next);
  };
  const reorder = (from, to) => {
    const next = [...sections];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setSections(next);
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Activez, renommez et ordonnez les sections. Glissez une ligne pour la déplacer : l'aperçu se met à jour aussitôt.
      </p>

      <ul className="space-y-2">
        {sections.map((section, index) => (
          <DragRow key={section.key} index={index} onReorder={reorder}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => update(index, { active: !section.active })}
                className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", section.active ? "bg-[#E5242A]" : "bg-[#D1D5DB]")}
                aria-label={`Activer ${section.label}`}
              >
                <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", section.active ? "left-[18px]" : "left-0.5")} />
              </button>
              <span className="flex-1 text-[12.5px] font-semibold text-[#111]">{section.label}</span>
              <button type="button" onClick={() => move(index, -1)} aria-label="Monter" className="p-1 text-muted-foreground hover:text-[#111]">
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => move(index, 1)} aria-label="Descendre" className="p-1 text-muted-foreground hover:text-[#111]">
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
            {TITLE_KEYS.includes(section.key) && (
              <input
                value={section.title || ""}
                onChange={(e) => update(index, { title: e.target.value })}
                placeholder="Titre affiché (optionnel)"
                className="mt-2 min-h-9 w-full rounded-lg border border-[#E5E7EB] px-2.5 text-base outline-none focus:border-[#E5242A] sm:text-[12px]"
              />
            )}
          </DragRow>
        ))}
      </ul>
    </div>
  );
}

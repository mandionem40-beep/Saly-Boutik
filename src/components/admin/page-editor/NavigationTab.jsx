import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export default function NavigationTab({ config, onChange }) {
  const nav = config.nav || [];

  const setNav = (next) => onChange({ ...config, nav: next.map((n, i) => ({ ...n, order: i })) });
  const update = (i, patch) => setNav(nav.map((n, idx) => (idx === i ? { ...n, ...patch } : n)));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= nav.length) return;
    const next = [...nav];
    [next[i], next[j]] = [next[j], next[i]];
    setNav(next);
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Les couleurs et les icônes de la navigation restent celles de Saly Boutik. Vous pouvez activer et ordonner les
        onglets.
      </p>

      <ul className="space-y-2">
        {nav.map((item, i) => (
          <li key={item.key} className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] p-2.5">
            <button
              type="button"
              onClick={() => update(i, { active: !item.active })}
              className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", item.active ? "bg-[#E5242A]" : "bg-[#D1D5DB]")}
              aria-label={`Activer ${item.label}`}
            >
              <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", item.active ? "left-[18px]" : "left-0.5")} />
            </button>
            <span className="flex-1 text-[13px] font-semibold text-[#111]">{item.label}</span>
            <button type="button" onClick={() => move(i, -1)} aria-label="Monter" className="p-1 text-muted-foreground hover:text-[#111]">
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => move(i, 1)} aria-label="Descendre" className="p-1 text-muted-foreground hover:text-[#111]">
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

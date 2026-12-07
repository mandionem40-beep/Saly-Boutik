import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { PLATFORMS, PLATFORM_BY_KEY, emptyLink, platformOf } from "@/lib/platforms";
import PlatformIcon from "@/components/public/PlatformIcon";
import DragRow from "./DragRow";
import { cn } from "@/lib/utils";

const inputClass =
  "min-h-10 w-full rounded-lg border border-[#E5E7EB] px-2.5 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";
const iconBtn = "p-1 text-muted-foreground hover:text-[#111]";

function prefill(config, key) {
  if (key === "maps") return config.maps_url || "";
  if (key === "x") return config.x_account || "";
  return config[key] || "";
}

export default function LinksTab({ config, onChange, maxLinks }) {
  const links = config.links || [];
  const selected = new Set(links.map((link) => platformOf(link).key));

  const setLinks = (next) => onChange({ ...config, links: next.map((link, i) => ({ ...link, order: i })) });
  const update = (index, patch) => setLinks(links.map((link, i) => (i === index ? { ...link, ...patch } : link)));
  const remove = (index) => setLinks(links.filter((_, i) => i !== index));
  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    const next = [...links];
    [next[index], next[target]] = [next[target], next[index]];
    setLinks(next);
  };
  const reorder = (from, to) => {
    const next = [...links];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setLinks(next);
  };

  const togglePlatform = (key) => {
    if (selected.has(key)) {
      setLinks(links.filter((link) => platformOf(link).key !== key));
      return;
    }
    setLinks([...links, { ...emptyLink(key), url: prefill(config, key) }]);
  };

  const activeCount = links.filter((l) => l.active !== false && String(l.url || "").trim()).length;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[13px] font-bold text-[#111]">Applications affichées sur la page</p>
        <p className="text-[11px] text-muted-foreground">
          Cochez une application : seuls les champs nécessaires apparaissent. Un bouton n'est visible que si son lien est renseigné.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {PLATFORMS.map((platform) => {
          const checked = selected.has(platform.key);
          return (
            <label
              key={platform.key}
              className={cn(
                "flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 text-[12px] font-semibold transition-colors",
                checked ? "border-[#E5242A] bg-[#FDECEC] text-[#111]" : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
              )}
            >
              <input type="checkbox" checked={checked} onChange={() => togglePlatform(platform.key)} className="h-3.5 w-3.5 accent-[#E5242A]" />
              <PlatformIcon name={platform.key} className="h-4 w-4 shrink-0" />
              <span className="truncate">{platform.label}</span>
            </label>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F8F9FA] p-2.5">
        <p className="text-[11px] font-medium text-muted-foreground">
          {activeCount} bouton(s) affiché(s)
          {maxLinks ? ` · limite de l'offre : ${maxLinks}` : ""}
        </p>
        <div className="flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white p-0.5">
          {[
            { key: "grid", label: "Grille" },
            { key: "list", label: "Liste" },
          ].map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => onChange({ ...config, social_style: option.key })}
              className={cn(
                "min-h-7 rounded-md px-2 text-[11px] font-semibold",
                (config.social_style || "grid") === option.key ? "bg-[#111] text-white" : "text-[#4A4A4A]"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {maxLinks && links.length > maxLinks && (
        <p className="rounded-lg bg-[#FEF3C7] px-3 py-2 text-[11px] font-medium text-[#92400E]">
          Cette page dépasse la limite de boutons de l'offre. Exception administrateur appliquée.
        </p>
      )}

      {links.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#E5E7EB] p-4 text-center text-[12px] text-muted-foreground">
          Aucune application sélectionnée.
        </p>
      ) : (
        <ul className="space-y-2">
          {links.map((link, index) => {
            const platform = PLATFORM_BY_KEY[platformOf(link).key];
            const kind = platform.kind;
            return (
              <DragRow key={`${platform.key}-${index}`} index={index} onReorder={reorder}>
                <div className="flex items-center gap-2">
                  <PlatformIcon name={platform.key} className="h-5 w-5 shrink-0" />
                  <span className="flex-1 truncate text-[12.5px] font-bold text-[#111]">{platform.label}</span>
                  <button
                    type="button"
                    onClick={() => update(index, { active: link.active === false })}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                      link.active === false ? "bg-[#F1F2F4] text-[#6B7280]" : "bg-[#DCFCE7] text-[#166534]"
                    )}
                  >
                    {link.active === false ? "Masqué" : "Actif"}
                  </button>
                  <button type="button" onClick={() => move(index, -1)} aria-label="Monter" className={iconBtn}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => move(index, 1)} aria-label="Descendre" className={iconBtn}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => remove(index)} aria-label="Retirer" className="p-1 text-muted-foreground hover:text-[#E5242A]">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2 space-y-2">
                  <input
                    value={link.url || ""}
                    onChange={(e) => update(index, { url: e.target.value })}
                    placeholder={platform.placeholder}
                    inputMode={kind === "tel" || kind === "whatsapp" ? "tel" : kind === "email" ? "email" : "url"}
                    className={inputClass}
                  />
                  {(kind === "whatsapp" || kind === "tel") && (
                    <input
                      value={link.label || ""}
                      onChange={(e) => update(index, { label: e.target.value })}
                      placeholder="Nom du bouton (optionnel)"
                      className={inputClass}
                    />
                  )}
                  {kind === "whatsapp" && (
                    <input
                      value={link.message || ""}
                      onChange={(e) => update(index, { message: e.target.value })}
                      placeholder="Message d'accueil prérempli (optionnel)"
                      className={inputClass}
                    />
                  )}
                  {kind === "maps" && (
                    <p className="text-[10.5px] text-muted-foreground">Collez un lien Google Maps ou saisissez l'adresse du commerce.</p>
                  )}
                </div>
              </DragRow>
            );
          })}
        </ul>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Glissez une ligne pour changer l'ordre des icônes. Les couleurs de la barre supérieure et de la navigation restent
        celles de Saly Boutik.
      </p>
    </div>
  );
}

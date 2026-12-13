import { CARD_LAYOUTS, CATEGORY_LAYOUTS, STORY_DURATIONS, STORY_TYPES } from "@/lib/plan-limits";
import { CONTENT_TYPES } from "@/lib/activity-config";
import { cn } from "@/lib/utils";

const NUMBERS = [
  ["max_categories", "Catégories"],
  ["max_gallery", "Photos / contenu"],
  ["max_stories", "Stories actives"],
  ["max_story_video_mb", "Vidéo (Mo)"],
  ["max_video_seconds", "Vidéo (s)"],
  ["max_image_mb", "Image (Mo)"],
];

const selectClass =
  "mt-0.5 min-h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-1 text-base outline-none focus:border-[#E5242A] sm:text-[12px]";

/** Éditeur des droits d'un forfait : Stories, médias et modèles de vitrine. */
export default function OfferPlanEditor({ draft, onChange }) {
  const toggle = (key, value) => {
    const current = Array.isArray(draft[key]) ? draft[key] : [];
    onChange({ [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] });
  };

  const storyTypes = Array.isArray(draft.story_types) ? draft.story_types : [];
  const storyDurations = Array.isArray(draft.story_durations) ? draft.story_durations : [];
  const contentTypes = Array.isArray(draft.content_types) ? draft.content_types : [];

  return (
    <div className="mt-3 rounded-lg bg-[#F8F9FA] p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Stories, médias & vitrine</p>

      <div className="mt-2 grid grid-cols-3 gap-2">
        {NUMBERS.map(([key, label]) => (
          <div key={key}>
            <label className="text-[10px] font-medium text-muted-foreground">{label}</label>
            <input
              value={draft[key] ?? 0}
              onChange={(e) => onChange({ [key]: e.target.value })}
              inputMode="numeric"
              className="mt-0.5 min-h-9 w-full rounded-md border border-[#E5E7EB] px-2 text-base outline-none focus:border-[#E5242A] sm:text-[12px]"
            />
          </div>
        ))}
        <div>
          <label className="text-[10px] font-medium text-muted-foreground">Cartes</label>
          <select value={draft.card_layout || "standard"} onChange={(e) => onChange({ card_layout: e.target.value })} className={selectClass}>
            {CARD_LAYOUTS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-medium text-muted-foreground">Catégories</label>
          <select value={draft.category_layout || "band"} onChange={(e) => onChange({ category_layout: e.target.value })} className={selectClass}>
            {CATEGORY_LAYOUTS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {STORY_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => toggle("story_types", t.value)}
            className={cn(
              "min-h-8 rounded-full border px-2.5 text-[11px] font-semibold",
              storyTypes.includes(t.value) ? "border-[#E5242A] bg-[#FDECEC] text-[#991B1B]" : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {STORY_DURATIONS.map((d) => (
          <button
            key={d.value}
            type="button"
            onClick={() => toggle("story_durations", d.value)}
            className={cn(
              "min-h-8 rounded-full border px-2.5 text-[11px] font-semibold",
              storyDurations.includes(d.value) ? "border-[#111] bg-[#111] text-white" : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
            )}
          >
            {d.label}
          </button>
        ))}
      </div>

      <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Types de contenus autorisés</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {CONTENT_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => toggle("content_types", t.value)}
            className={cn(
              "min-h-8 rounded-full border px-2.5 text-[11px] font-semibold",
              contentTypes.includes(t.value) ? "border-[#E5242A] bg-[#FDECEC] text-[#991B1B]" : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-[11px] font-medium text-[#111]">
          <input
            type="checkbox"
            checked={draft.allow_videos === true}
            onChange={(e) => onChange({ allow_videos: e.target.checked })}
            className="h-4 w-4 accent-[#E5242A]"
          />
          Vidéos autorisées
        </label>
        <label className="flex items-center gap-2 text-[11px] font-medium text-[#111]">
          <input
            type="checkbox"
            checked={draft.allow_flash_promotions !== false}
            onChange={(e) => onChange({ allow_flash_promotions: e.target.checked })}
            className="h-4 w-4 accent-[#E5242A]"
          />
          Promotions Flash
        </label>
      </div>

      <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
        Stories actives à 0 = fonctionnalité désactivée pour ce forfait. Ces limites sont vérifiées côté serveur.
      </p>
    </div>
  );
}

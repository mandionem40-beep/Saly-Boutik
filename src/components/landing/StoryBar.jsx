import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

/**
 * Bande de Stories façon Snapchat : cartes verticales 9:16 (et non des
 * cercles), visuel en fond, titre superposé, état « vu » atténué.
 */
export default function StoryBar({ stories = [], seen = [], onOpen, accent = "#E5242A" }) {
  if (!stories.length) return null;

  return (
    <div className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto border-b border-[#F1F2F4] px-1 py-2.5 sm:gap-2.5">
      {stories.map((story, index) => {
        const isSeen = seen.includes(index);
        const label = story.title || story.label || "Story";
        return (
          <button
            key={story.id}
            type="button"
            onClick={() => onOpen(index)}
            aria-label={`Ouvrir la story ${label}`}
            className={cn(
              "group relative h-[154px] w-[96px] shrink-0 overflow-hidden rounded-2xl bg-[#111] text-left transition-transform duration-150 active:scale-[0.97] sm:h-[176px] sm:w-[110px]",
              isSeen ? "ring-2 ring-[#E5E7EB]" : "shadow-[0_10px_22px_-14px_rgba(0,0,0,0.8)]"
            )}
          >
            {story.image ? (
              <Image
                src={story.image}
                alt=""
                fittingType="fill"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <span
                className="absolute inset-0 flex items-center justify-center font-display text-2xl font-extrabold text-white/90"
                style={{ background: `linear-gradient(160deg, ${accent}, #111)` }}
              >
                {label[0]}
              </span>
            )}

            <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/45" />

            <span className="absolute inset-x-1.5 top-1.5 flex items-start justify-between gap-1">
              {story.type === "FLASH" && story.discount ? (
                <span className="rounded-full bg-[#E5242A] px-1.5 py-0.5 text-[8.5px] font-extrabold leading-none text-white">
                  -{story.discount}%
                </span>
              ) : (
                <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[8px] font-extrabold uppercase leading-none text-white backdrop-blur">
                  {story.type === "VIDEO" ? "Vidéo" : story.type === "NEW" ? "Nouveau" : story.type === "PRODUCT" ? "Produit" : "Flash"}
                </span>
              )}
              {isSeen && (
                <span className="rounded-full bg-black/50 px-1.5 py-0.5 text-[8px] font-bold uppercase leading-none text-white/90">
                  Vu
                </span>
              )}
            </span>

            <span className="absolute inset-x-2 bottom-2 block">
              <span className="line-clamp-2 text-[10.5px] font-extrabold leading-tight text-white drop-shadow sm:text-[11px]">
                {label}
              </span>
            </span>

            {isSeen && <span className="absolute inset-0 bg-white/25" />}
          </button>
        );
      })}
    </div>
  );
}

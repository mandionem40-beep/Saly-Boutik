import { Sparkles } from "lucide-react";
import { Image } from "@/components/ui/image";
import { optimizedImage } from "@/lib/image-url";

/**
 * Couverture du commerçant : image pleine, ratio maîtrisé sur mobile comme sur
 * tablette. L'effet appliqué à la photo est choisi par l'administrateur
 * (aucun, vignette, teinte de marque, cadre lumineux).
 */
export default function Banner({ business, theme, wide = false }) {
  const effect = business.banner_effect || "vignette";

  return (
    <div className="relative isolate w-full overflow-hidden" style={{ background: theme.secondary }}>
      <div
        className={`relative aspect-[16/10] max-h-[300px] w-full sm:aspect-[16/6] sm:max-h-[330px] ${
          wide ? "lg:aspect-[16/5] lg:max-h-[440px]" : ""
        }`}
      >
        {business.cover_image ? (
          <Image src={optimizedImage(business.cover_image)} alt={business.name} fittingType="fill" className="h-full w-full" />
        ) : (
          <div
            className="h-full w-full"
            style={{ background: `linear-gradient(130deg, ${theme.primary}, ${theme.secondary})` }}
          />
        )}

        {effect === "vignette" && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: "radial-gradient(ellipse 78% 72% at 50% 42%, transparent 30%, rgba(17,17,17,0.55) 100%)",
            }}
          />
        )}

        {effect === "duotone" && (
          <div
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{ background: theme.primary, mixBlendMode: "color" }}
          />
        )}

        {effect === "frame" && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow:
                "inset 0 0 0 2px rgba(255,255,255,0.55), inset 0 0 0 6px rgba(17,17,17,0.12), inset 0 0 64px rgba(17,17,17,0.32)",
            }}
          />
        )}

        {business.banner_badge && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white backdrop-blur-sm sm:left-6">
            <Sparkles className="h-3 w-3" />
            {business.banner_badge}
          </span>
        )}
      </div>
    </div>
  );
}

import BusinessPageView from "@/components/public/BusinessPageView";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const METAL =
  "bg-[linear-gradient(148deg,#ffffff_0%,#c7cace_16%,#f7f8f9_32%,#9a9da3_50%,#e9eaec_66%,#7f8288_84%,#d7d9dc_100%)]";

/**
 * Smartphone isolé. Avec `image`, l'écran affiche la maquette fournie telle
 * quelle (aucune déformation, ratio de l'image respecté) ; sinon il affiche la
 * véritable page commerçant (même composant que la page publique), défilable.
 * Le fond est transparent : seul l'appareil est rendu.
 */
export default function DemoPhone({
  data,
  image,
  className,
  screenAspect = "aspect-[9/19]",
  frameless = false,
  plain = false,
}) {
  if (!data && !image) return null;

  // Image déjà détourée (téléphone sur fond transparent) : rendue telle quelle.
  if (plain && image) {
    return (
      <Image
        src={image}
        alt={data?.business?.name || "Aperçu d'une page commerçant Saly Boutik"}
        fittingType="fit"
        className={cn("block h-auto w-full", className)}
      />
    );
  }

  // Version sans châssis : l'écran seul, à la taille de la maquette (aucun fond blanc).
  if (frameless && image) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-[2rem] shadow-[0_50px_95px_-40px_rgba(0,0,0,0.85)]",
          className
        )}
      >
        <Image
          src={image}
          alt={data?.business?.name || "Aperçu d'une page commerçant Saly Boutik"}
          fittingType="fit"
          className="block h-auto w-full"
        />
        <div className="pointer-events-none absolute inset-0 rounded-[2rem] ring-1 ring-inset ring-black/10" />
      </div>
    );
  }

  return (
    <div className={cn("relative w-[300px]", className)}>
      {/* Boutons latéraux */}
      <span className={cn("absolute -left-[2px] top-[19%] z-10 h-9 w-[3px] rounded-l-sm", METAL)} />
      <span className={cn("absolute -left-[2px] top-[28%] z-10 h-14 w-[3px] rounded-l-sm", METAL)} />
      <span className={cn("absolute -right-[2px] top-[26%] z-10 h-16 w-[3px] rounded-r-sm", METAL)} />

      {/* Châssis métallique */}
      <div className={cn("relative rounded-[3.05rem] p-[3px] shadow-[0_45px_85px_-38px_rgba(0,0,0,0.85)]", METAL)}>
        <div className="rounded-[2.9rem] bg-[#0a0a0c] p-[9px]">
          <div className="relative overflow-hidden rounded-[2.45rem] bg-white">
            {image ? (
              <div className={cn("relative overflow-hidden bg-white", screenAspect)}>
                <Image
                  src={image}
                  alt={data?.business?.name || "Aperçu d'une page commerçant Saly Boutik"}
                  fittingType="fit"
                  className="h-full w-full object-contain object-top"
                />
              </div>
            ) : (
              <div className={cn("no-scrollbar overflow-y-auto overflow-x-hidden", screenAspect)}>
                <BusinessPageView data={data} preview />
              </div>
            )}

            {/* Encoche */}
            <div className="pointer-events-none absolute left-1/2 top-[7px] z-40 h-[19px] w-[78px] -translate-x-1/2 rounded-full bg-[#0a0a0c]" />
            {/* Liseré d'écran */}
            <div className="pointer-events-none absolute inset-0 rounded-[2.45rem] ring-1 ring-inset ring-white/10" />
          </div>
        </div>
      </div>
    </div>
  );
}

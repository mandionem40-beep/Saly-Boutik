import { BadgeCheck, MapPin } from "lucide-react";
import { Image } from "@/components/ui/image";
import { optimizedImage } from "@/lib/image-url";

/**
 * Identité du commerce : logo, nom, badge de vérification réel, slogan et
 * localisation. Bloc centré, sans carte : le logo chevauche la couverture
 * quand elle existe, sinon l'ensemble prend simplement sa place. Sur
 * ordinateur, seul le logo chevauche la couverture : le nom reste en dessous.
 */
export default function IdentityCard({ business, theme, overlap = true, wide = false, actions = null }) {
  const initials = (business.name || "SQ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  // Ordinateur : identité en ligne (logo, nom, slogan à gauche, actions à droite).
  const lg = (cls) => (wide ? cls : "");

  return (
    <div
      className={`relative z-10 flex flex-col items-center text-center ${overlap ? "-mt-11" : "mt-5"} ${lg(
        "lg:flex-row lg:items-start lg:gap-6 lg:text-left"
      )} ${overlap ? lg("lg:mt-0") : ""}`}
    >
      <div
        className={`flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-[24px] bg-white sm:h-20 sm:w-20 ${lg(
          "lg:h-32 lg:w-32 lg:rounded-[32px]"
        )} ${overlap ? lg("lg:-mt-16") : ""}`}
        style={{
          border: `1px solid ${theme.primary}1A`,
          boxShadow: `0 0 0 5px ${theme.background}, 0 18px 34px -26px rgba(17,17,17,0.9)`,
        }}
      >
        {business.logo ? (
          <Image src={optimizedImage(business.logo)} alt={business.name} fittingType="fit" className="h-full w-full" />
        ) : (
          <span className="font-display text-xl font-extrabold sm:text-2xl" style={{ color: theme.primary }}>
            {initials}
          </span>
        )}
      </div>

      <div className={`flex min-w-0 flex-col items-center ${lg("lg:flex-1 lg:items-start lg:pt-4")}`}>
      <div className={`mt-3 flex items-center justify-center gap-1.5 px-2 ${lg("lg:mt-0 lg:justify-start lg:px-0")}`}>
        <p
          className={`min-w-0 truncate font-display text-[21px] font-extrabold leading-tight sm:text-[23px] ${lg("lg:text-[34px]")}`}
          style={{ color: theme.text }}
        >
          {business.name}
        </p>
        {business.verified === true && (
          <BadgeCheck
            className="h-[18px] w-[18px] shrink-0 sm:h-5 sm:w-5"
            style={{ color: theme.primary }}
            aria-label="Commerce vérifié"
          />
        )}
      </div>

      {business.tagline && (
        <p className={`mt-1 line-clamp-2 max-w-[92%] text-[12.5px] font-medium leading-snug text-muted-foreground ${lg("lg:max-w-2xl lg:text-[15px]")}`}>
          {business.tagline}
        </p>
      )}

      {(business.city || business.address) && (
        <span
          className="mt-2.5 inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
          style={{ background: `${theme.primary}0F`, color: theme.primary }}
        >
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">{business.city || business.address}</span>
        </span>
      )}
      </div>

      {wide && actions ? <div className="hidden shrink-0 items-center gap-2 pt-5 lg:flex">{actions}</div> : null}
    </div>
  );
}

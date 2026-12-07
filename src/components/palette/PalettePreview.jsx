import { Image } from "@/components/ui/image";
import { luminance } from "@/lib/palette-generator";

const onColor = (value) => (luminance(value) > 0.45 ? "#111111" : "#FFFFFF");

/**
 * Aperçu miniature d'une boutique avec une palette : couverture, logo, nom,
 * carte produit, prix, bouton de commande et WhatsApp.
 */
export default function PalettePreview({ palette, business, className = "" }) {
  const name = business?.name || "Votre boutique";
  const logo = business?.logo;
  const cover = business?.cover_image;
  const dark = luminance(palette.background) < 0.4;
  const card = dark ? "rgba(255,255,255,0.10)" : "#FFFFFF";

  return (
    <div
      className={`overflow-hidden rounded-lg border ${className}`}
      style={{ background: palette.background, borderColor: `${palette.text}1A` }}
      aria-hidden="true"
    >
      <div className="relative h-12 w-full" style={{ background: palette.primary }}>
        {cover ? (
          <Image src={cover} alt="" fittingType="fill" className="h-full w-full object-cover" />
        ) : null}
        <span
          className="absolute inset-0"
          style={{ background: `linear-gradient(180deg, ${palette.primary}00 15%, ${palette.background}D9 100%)` }}
        />
        <span
          className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border"
          style={{ background: "#FFFFFF", borderColor: `${palette.background}CC` }}
        >
          {logo ? (
            <Image src={logo} alt="" fittingType="fill" className="h-full w-full" />
          ) : (
            <span className="h-2 w-2 rounded-full" style={{ background: palette.primary }} />
          )}
        </span>
        <span
          className="absolute right-1.5 top-1.5 rounded-full px-1.5 py-[2px] text-[6px] font-extrabold uppercase tracking-wide"
          style={{ background: palette.accent, color: onColor(palette.accent) }}
        >
          Promo
        </span>
      </div>

      <div className="px-1.5 pb-1.5">
        <p className="truncate text-[8.5px] font-extrabold leading-tight" style={{ color: palette.text }}>
          {name}
        </p>

        <div
          className="mt-1 rounded-md border p-1"
          style={{ background: card, borderColor: `${palette.text}1F` }}
        >
          <div className="flex items-center gap-1">
            <span
              className="h-6 w-6 shrink-0 rounded"
              style={{ background: palette.accent, opacity: 0.22 }}
            />
            <span className="min-w-0 flex-1">
              <span
                className="block h-1 w-full rounded-full"
                style={{ background: palette.text, opacity: 0.55 }}
              />
              <span
                className="mt-1 block h-1 w-2/3 rounded-full"
                style={{ background: palette.text, opacity: 0.22 }}
              />
              <span className="mt-1 block text-[6.5px] font-extrabold" style={{ color: palette.primary }}>
                7 500 FCFA
              </span>
            </span>
          </div>
        </div>

        <div className="mt-1 flex items-center gap-1">
          <span
            className="flex-1 rounded text-center text-[6.5px] font-extrabold leading-[14px]"
            style={{ background: palette.button_color, color: onColor(palette.button_color) }}
          >
            Commander
          </span>
          <span
            className="rounded px-1 text-[6.5px] font-extrabold leading-[14px]"
            style={{ background: palette.accent, color: onColor(palette.accent) }}
          >
            WhatsApp
          </span>
        </div>
      </div>
    </div>
  );
}

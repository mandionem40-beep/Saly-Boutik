import { waLink } from "@/lib/format";
import { contrastText } from "@/lib/business-page";
import PlatformIcon from "./PlatformIcon";

/** Bouton principal « Commander sur WhatsApp », avec le logo officiel. */
export default function WhatsappCta({ business, theme, onTrack }) {
  // Bouton masqué si le commerçant coupe le contact WhatsApp (le numéro reste
  // enregistré et peut être réactivé à tout moment).
  if (business.whatsapp_enabled === false) return null;
  const number = business.whatsapp || business.phone;
  if (!number) return null;

  const href = waLink(
    number,
    `Bonjour ${business.name}, je vous contacte depuis votre page Saly Boutik.`
  );
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={onTrack}
      className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl text-[14px] font-extrabold shadow-[0_18px_36px_-22px_rgba(8,123,255,0.95)] transition-transform duration-150 active:scale-[0.98]"
      style={{
        background: `linear-gradient(120deg, ${theme.button_color}, ${theme.primary})`,
        color: contrastText(theme.button_color),
      }}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
        <PlatformIcon name="whatsapp" className="h-5 w-5" />
      </span>
      Commander sur WhatsApp
    </a>
  );
}

import { ChevronRight } from "lucide-react";
import { linkHref } from "@/lib/business-page";
import { platformOf } from "@/lib/platforms";
import PlatformIcon from "./PlatformIcon";

const SHORT = {
  whatsapp_business: "WhatsApp B.",
  whatsapp_group: "Groupe",
  website: "Site",
  maps: "Maps",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  messenger: "Messenger",
};

function labelOf(link) {
  const platform = platformOf(link);
  return SHORT[platform.key] || link.label || platform.label;
}

/**
 * Icônes compactes des réseaux sociaux : vrais logos officiels, nom dessous,
 * défilement horizontal sur mobile. Seuls les liens renseignés sont affichés.
 */
export default function SocialLinks({ links, business, theme, variant = "grid", onTrack }) {
  const items = (links || [])
    .map((link) => ({ link, platform: platformOf(link), href: linkHref(link, business) }))
    .filter((item) => item.href);

  if (!items.length) return null;

  if (variant === "list") {
    return (
      <ul className="space-y-1.5">
        {items.map(({ link, platform, href }, i) => (
          <li key={`${platform.key}-${i}`}>
            <a
              href={href}
              target={platform.kind === "tel" || platform.kind === "email" ? undefined : "_blank"}
              rel="noreferrer"
              onClick={onTrack?.(platform.key)}
              className="flex min-h-11 items-center gap-2.5 rounded-xl bg-white px-3 py-2 shadow-[0_6px_18px_-16px_rgba(17,17,17,0.8)] transition active:scale-[0.99]"
              style={{ border: `1px solid ${theme.primary}14` }}
            >
              <PlatformIcon name={platform.key} className="h-5 w-5" />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold" style={{ color: theme.text }}>
                {link.label || platform.label}
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-6 sm:gap-2.5 sm:overflow-visible sm:px-0">
      {items.map(({ link, platform, href }, i) => (
        <a
          key={`${platform.key}-${i}`}
          href={href}
          target={platform.kind === "tel" || platform.kind === "email" ? undefined : "_blank"}
          rel="noreferrer"
          onClick={onTrack?.(platform.key)}
          className="flex w-[66px] shrink-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 transition-transform duration-150 active:scale-[0.92] sm:w-auto"
          style={{ background: `${theme.primary}0A`, border: `1px solid ${theme.primary}14` }}
        >
          <PlatformIcon name={platform.key} className="h-[26px] w-[26px]" />
          <span
            className="w-full truncate text-center text-[9.5px] font-semibold leading-tight"
            style={{ color: theme.text }}
          >
            {labelOf(link)}
          </span>
        </a>
      ))}
    </div>
  );
}

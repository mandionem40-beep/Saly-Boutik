import { BadgeCheck, Banknote, ChevronRight, Gift, Leaf, MessageCircle, RotateCcw, ShieldCheck, Zap } from "lucide-react";
import { normalizeTrustBadges } from "@/lib/trust-badges";

const ICONS = {
  zap: Zap,
  banknote: Banknote,
  badge: BadgeCheck,
  chat: MessageCircle,
  return: RotateCcw,
  shield: ShieldCheck,
  leaf: Leaf,
  gift: Gift,
};

/**
 * Badges de confiance choisis par le commerçant.
 * variant : "row" (vitrine), "grid" (fiche produit) ou "strip" (panier).
 * Le badge « Conseil » devient un bouton vers WhatsApp quand un lien est fourni.
 */
export default function TrustBadges({ badges, theme, variant = "row", whatsappHref = "", className = "" }) {
  const list = normalizeTrustBadges(badges);
  if (!list.length) return null;
  const primary = theme?.primary || "#E5242A";
  const text = theme?.text || "#111";

  if (variant === "strip") {
    return (
      <ul className={`flex flex-wrap gap-1.5 ${className}`}>
        {list.map((badge) => {
          const Icon = ICONS[badge.icon] || BadgeCheck;
          return (
            <li
              key={badge.key}
              className="inline-flex items-center gap-1 rounded-full bg-[#F7F8FA] px-2 py-1 text-[10.5px] font-semibold text-[#374151]"
            >
              <Icon className="h-3 w-3 shrink-0" style={{ color: primary }} />
              {badge.title}
            </li>
          );
        })}
      </ul>
    );
  }

  const grid = variant === "grid";
  return (
    <ul
      className={
        grid
          ? `grid grid-cols-2 gap-2 ${className}`
          : `-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden ${className}`
      }
    >
      {list.map((badge, index) => {
        const Icon = ICONS[badge.icon] || BadgeCheck;
        const href = badge.action === "whatsapp" && whatsappHref ? whatsappHref : "";
        const body = (
          <>
            <span
              className={`sb-trust-icon relative flex shrink-0 ${grid ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl"} items-center justify-center overflow-hidden text-white`}
              style={{ background: `linear-gradient(140deg, ${primary}, ${primary}CC)`, boxShadow: `0 10px 20px -12px ${primary}` }}
            >
              <Icon className={grid ? "h-4 w-4" : "h-[18px] w-[18px]"} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block font-extrabold leading-tight ${grid ? "line-clamp-2 text-[11.5px]" : "truncate text-[12.5px]"}`} style={{ color: text }}>
                {badge.title}
              </span>
              <span className={`mt-0.5 block text-[10.5px] leading-tight text-muted-foreground ${grid ? "line-clamp-2" : "truncate"}`}>{badge.sub}</span>
            </span>
            {href ? <ChevronRight className="h-4 w-4 shrink-0 opacity-50" /> : null}
          </>
        );
        const tile = `sb-rise flex h-full items-center ${grid ? "gap-2" : "gap-2.5"} rounded-2xl bg-white/90 p-2.5 shadow-[0_14px_34px_-30px_rgba(17,17,17,0.9)] backdrop-blur ${
          grid ? "" : "min-w-[200px] snap-start sm:min-w-0"
        }`;
        const style = { border: `1px solid ${primary}1F`, "--d": index };
        return (
          <li key={badge.key} className={grid ? "min-w-0" : "min-w-0 shrink-0 sm:shrink"}>
            {href ? (
              <a href={href} target="_blank" rel="noreferrer" className={`${tile} transition-transform active:scale-[0.98]`} style={style}>
                {body}
              </a>
            ) : (
              <div className={tile} style={style}>
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock } from "lucide-react";
import { Image } from "@/components/ui/image";
import { optimizedImage } from "@/lib/image-url";
import { formatMoney } from "@/lib/currencies";
import { discountPercent } from "@/lib/business-page";

/**
 * Bannière promotionnelle : réduction réellement configurée uniquement,
 * dates de validité, image du commerçant et bouton « En profiter ».
 */
export default function PromotionCard({ promotion, business, theme, preview = false, onTrack }) {
  const discount =
    promotion.discount ||
    (promotion.price && promotion.promo_price ? discountPercent(promotion.price, promotion.promo_price) : null);
  const ends = promotion.ends_on ? new Date(promotion.ends_on).toLocaleDateString("fr-FR") : null;

  const content = (
    <article
      className="relative overflow-hidden rounded-3xl text-white shadow-[0_22px_44px_-28px_rgba(6,26,58,0.9)]"
      style={{ background: `linear-gradient(135deg, ${theme.secondary} 0%, ${theme.primary} 100%)` }}
    >
      <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
      <span className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />

      <div className="relative flex items-stretch gap-3 p-4">
        <div className="min-w-0 flex-1">
          <span className="inline-flex rounded-full bg-white/18 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.16em]">
            Promotion
          </span>

          {discount ? (
            <p className="mt-2 font-display text-[21px] font-extrabold leading-none sm:text-[25px]">
              Jusqu'à -{discount} %
            </p>
          ) : (
            <p className="mt-2 font-display text-[17px] font-extrabold leading-tight sm:text-[19px]">
              {promotion.title}
            </p>
          )}

          <p className="mt-1 text-[11.5px] leading-snug text-white/85">
            {promotion.description || "Sur une sélection d'articles"}
          </p>

          {(promotion.promo_price || promotion.price) && (
            <p className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
              {promotion.promo_price ? (
                <span className="text-[13.5px] font-extrabold">
                  {formatMoney(promotion.promo_price, business.currency)}
                </span>
              ) : null}
              {promotion.price ? (
                <span className="text-[11px] text-white/65 line-through">
                  {formatMoney(promotion.price, business.currency)}
                </span>
              ) : null}
            </p>
          )}

          {ends && (
            <p className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] text-white/80">
              <Clock className="h-3 w-3" /> jusqu'au {ends}
            </p>
          )}

          <span
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[12px] font-extrabold"
            style={{ color: theme.primary }}
          >
            En profiter
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>

        {promotion.image && (
          <div className="h-[96px] w-[88px] shrink-0 self-center overflow-hidden rounded-2xl bg-white/10 sm:h-[128px] sm:w-[128px]">
            <Image
              src={optimizedImage(promotion.image)}
              alt={promotion.title}
              fittingType="fill"
              loading="lazy"
              className="h-full w-full"
            />
          </div>
        )}
      </div>
    </article>
  );

  if (preview) return content;

  if (promotion.product_id) {
    return (
      <Link
        to="/b/$slug/p/$productId"
        params={{ slug: business.slug, productId: promotion.product_id }}
        className="block transition-transform active:scale-[0.99]"
        onClick={onTrack?.("promotion")}
      >
        {content}
      </Link>
    );
  }

  return (
    <Link
      to="/b/$slug/catalogue"
      params={{ slug: business.slug }}
      className="block transition-transform active:scale-[0.99]"
      onClick={onTrack?.("promotion")}
    >
      {content}
    </Link>
  );
}

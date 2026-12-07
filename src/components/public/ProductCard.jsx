import { Link } from "@tanstack/react-router";
import { ImageOff, MapPin, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/currencies";
import { addLine } from "@/lib/cart";
import { contrastText, discountPercent, productWhatsappHref } from "@/lib/business-page";
import { activityFor, cardCta, detailChips, priceLabel } from "@/lib/activity-config";
import { hasVariants } from "@/lib/variants";
import PlatformIcon from "./PlatformIcon";
import ProductImage from "./ProductImage";

const IMAGE_BOX = {
  standard: "aspect-square",
  compact: "aspect-square",
  premium: "aspect-[4/5]",
  gallery: "aspect-[3/4]",
  list: "aspect-square",
};

/**
 * Carte de contenu universelle : produit, plat, location, véhicule,
 * prestation ou réalisation. L'affichage et le libellé du bouton suivent
 * la catégorie d'activité du commerce.
 */
export default function ProductCard({ product, business, theme, preview = false, onTrack, variant }) {
  const activity = business?.activity || activityFor(business);
  const mode = variant || business?.display_mode || "standard";
  // Un produit à variantes se commande uniquement depuis sa fiche, après le
  // choix de la couleur, de la taille ou de l'option.
  const withVariants = hasVariants(product);
  const waHref = withVariants ? "" : productWhatsappHref(business, product);
  const discount = product.old_price ? discountPercent(product.old_price, product.price) : null;
  const soldOut = product.stock_status === "out_of_stock";
  const chips = detailChips(product);
  const isList = mode === "list";
  const promoAllowed = business?.promo_badges !== false;
  const canBuy = !withVariants && !soldOut && !product.on_quote && Number.isFinite(Number(product.price));

  const addToCart = () => {
    addLine(business.slug, {
      productId: product.id,
      name: product.name,
      price: Number(product.price),
      image: product.image || "",
      details: (product.details || []).filter((detail) => detail && detail.value),
      quantity: 1,
    });
    toast.success(`${product.name} ajouté au panier`);
  };

  const badge = soldOut
    ? { text: "Indisponible", style: { background: "#F1F2F4", color: "#4A4A4A" } }
    : discount && promoAllowed
    ? { text: `-${discount}%`, style: { background: theme.primary, color: contrastText(theme.primary) } }
    : product.is_new
    ? { text: "Nouveau", style: { background: "#111111", color: "#FFFFFF" } }
    : null;

  const media = (
    <div className={`relative w-full overflow-hidden bg-[#F5F5F5] ${isList ? "h-full" : IMAGE_BOX[mode] || IMAGE_BOX.standard}`}>
      {product.image ? (
        <ProductImage src={product.image} alt={product.name} />
      ) : (
        <div className="flex h-full min-h-[84px] w-full items-center justify-center">
          <ImageOff className="h-6 w-6 text-[#C7C7C7]" />
        </div>
      )}
      {badge && (
        <span className="absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold" style={badge.style}>
          {badge.text}
        </span>
      )}
      {soldOut && <div className="absolute inset-0 bg-white/45" />}
    </div>
  );

  const body = (
    <div className={isList ? "min-w-0 flex-1 py-2 pr-2" : "p-2.5"}>
      <p
        className={`line-clamp-2 font-semibold leading-snug ${isList ? "text-[13px]" : mode === "compact" ? "text-[12px]" : "text-[12.5px]"}`}
        style={{ color: theme.text }}
      >
        {product.name}
      </p>

      {mode !== "compact" && product.duration && (
        <p className="mt-0.5 text-[10.5px] text-muted-foreground">{product.duration}</p>
      )}

      <p className="mt-1 flex flex-wrap items-baseline gap-1.5">
        <span
          className={`font-extrabold ${isList ? "text-[13.5px]" : "text-[13px]"}`}
          style={{ color: theme.primary }}
        >
          {priceLabel(product, business.currency)}
        </span>
        {product.old_price && !soldOut ? (
          <span className="text-[10.5px] text-muted-foreground line-through">
            {formatMoney(product.old_price, business.currency)}
          </span>
        ) : null}
      </p>

      {withVariants && mode !== "compact" && (
        <p className="mt-1 text-[10px] font-semibold" style={{ color: theme.primary }}>
          Plusieurs options disponibles
        </p>
      )}

      {chips.length > 0 && mode !== "compact" && (
        <div className="mt-1 flex flex-wrap gap-1">
          {chips.map((d) => (
            <span
              key={`${d.label}-${d.value}`}
              className="rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold"
              style={{ background: `${theme.primary}12`, color: theme.text }}
            >
              {d.value}
            </span>
          ))}
        </div>
      )}

      {product.location && mode !== "compact" && (
        <p className="mt-1 flex items-center gap-1 text-[10.5px] text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0" /> <span className="truncate">{product.location}</span>
        </p>
      )}
    </div>
  );

  const ctaLabel = cardCta(product, activity);

  return (
    <div
      className={`group overflow-hidden rounded-2xl bg-white shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)] transition-shadow duration-300 hover:shadow-[0_18px_40px_-26px_rgba(17,17,17,0.55)] ${
        isList ? "flex items-stretch" : ""
      }`}
      style={{ border: `1px solid ${theme.primary}1F` }}
    >
      {isList ? (
        <>
          <div className="w-[92px] shrink-0 self-stretch">{media}</div>
          {preview ? (
            body
          ) : (
            <Link
              to="/b/$slug/p/$productId"
              params={{ slug: business.slug, productId: product.id }}
              className="min-w-0 flex-1"
              onClick={onTrack?.("produit")}
            >
              {body}
            </Link>
          )}
          {waHref && !soldOut && (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              onClick={onTrack?.("produit_whatsapp")}
              aria-label={ctaLabel}
              className="flex w-11 shrink-0 items-center justify-center border-l text-[#128C7E] active:bg-[#F0FDF4]"
              style={{ borderColor: `${theme.primary}14` }}
            >
              <PlatformIcon name="whatsapp" className="h-4 w-4" />
            </a>
          )}
        </>
      ) : (
        <>
          {preview ? (
            <div>{media}</div>
          ) : (
            <Link
              to="/b/$slug/p/$productId"
              params={{ slug: business.slug, productId: product.id }}
              className="block"
              onClick={onTrack?.("produit")}
            >
              {media}
            </Link>
          )}
          {preview ? (
            body
          ) : (
            <Link
              to="/b/$slug/p/$productId"
              params={{ slug: business.slug, productId: product.id }}
              className="block"
              onClick={onTrack?.("produit")}
            >
              {body}
            </Link>
          )}
          {(waHref && !soldOut) || canBuy ? (
            <div className="flex items-stretch border-t" style={{ borderColor: `${theme.primary}14` }}>
              {waHref && !soldOut ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  onClick={onTrack?.("produit_whatsapp")}
                  className="flex min-h-8 flex-1 items-center justify-center gap-1.5 px-2 text-[10.5px] font-bold transition-colors active:bg-[#F0FDF4]"
                  style={{ color: "#128C7E" }}
                >
                  <PlatformIcon name="whatsapp" className="h-3.5 w-3.5" />
                  {ctaLabel}
                </a>
              ) : null}
              {canBuy ? (
                <button
                  type="button"
                  onClick={addToCart}
                  aria-label="Ajouter au panier"
                  className="flex w-9 shrink-0 items-center justify-center border-l active:bg-[#F5F6F8]"
                  style={{ borderColor: `${theme.primary}14`, color: theme.primary }}
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

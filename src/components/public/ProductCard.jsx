import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Heart, ImageOff, MapPin, Plus } from "lucide-react";
import { Image } from "@/components/ui/image";
import { optimizedImage } from "@/lib/image-url";
import { flyToCart, toggleFavorite, useFavorites, useReveal } from "@/lib/shop-motion";
import { toast } from "sonner";
import { formatMoney } from "@/lib/currencies";
import { addLine } from "@/lib/cart";
import { contrastText, discountPercent, productWhatsappHref } from "@/lib/business-page";
import { activityFor, cardCta, detailChips, priceLabel } from "@/lib/activity-config";
import { hasVariants } from "@/lib/variants";
import PlatformIcon from "./PlatformIcon";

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
export default function ProductCard({ product, business, theme, preview = false, onTrack, variant, index = 0 }) {
  const [revealRef, shown] = useReveal();
  const mediaRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [added, setAdded] = useState(0);
  const favorites = useFavorites(business?.slug);
  const isFav = favorites.includes(String(product.id));
  const second = (product.images || []).find((src) => src && src !== product.image) || "";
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

  // Une image déjà en cache peut être chargée avant React : vérification directe.
  useEffect(() => {
    const img = mediaRef.current?.querySelector("img");
    if (img?.complete && img.naturalWidth) setLoaded(true);
    const timer = setTimeout(() => setLoaded(true), 2500);
    return () => clearTimeout(timer);
  }, [product.image]);

  const addToCart = (event) => {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    flyToCart(mediaRef.current, product.image ? optimizedImage(product.image, { width: 200 }) : "");
    setAdded((n) => n + 1);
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

  const onFavorite = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const on = toggleFavorite(business.slug, product.id);
    if (on) toast.success("Ajouté à vos favoris", { duration: 1400 });
  };

  const badge = soldOut
    ? { text: "Indisponible", style: { background: "#F1F2F4", color: "#4A4A4A" } }
    : discount && promoAllowed
      ? { text: `-${discount}%`, style: { background: theme.primary, color: contrastText(theme.primary) } }
      : product.is_new
        ? { text: "Nouveau", style: { background: "#111111", color: "#FFFFFF" } }
        : null;

  // Lien de la photo (fonction de rendu, pas un composant : l'image n'est jamais remontée).
  const mediaLink = (children) =>
    preview ? (
      <span className="absolute inset-0 z-0 block">{children}</span>
    ) : (
      <Link
        to="/b/$slug/p/$productId"
        params={{ slug: business.slug, productId: product.id }}
        onClick={onTrack?.("produit")}
        className="absolute inset-0 z-0 block"
        aria-label={product.name}
      >
        {children}
      </Link>
    );

  const media = (
    <div
      ref={mediaRef}
      data-loaded={loaded || !product.image ? "1" : "0"}
      className={`pc-media w-full ${isList ? "h-full" : IMAGE_BOX[mode] || IMAGE_BOX.standard}`}
    >
      {product.image ? (
        mediaLink(
          <>
            <span className="pc-img pc-img-a">
              <Image
                src={optimizedImage(product.image, { width: 700 })}
                alt={product.name}
                fittingType="fill"
                loading={index < 4 ? "eager" : "lazy"}
                decoding="async"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                onLoad={() => setLoaded(true)}
                className="h-full w-full object-cover"
              />
            </span>
            {second && !isList ? (
              <span className="pc-img pc-img-b">
                <Image
                  src={optimizedImage(second, { width: 700 })}
                  alt=""
                  fittingType="fill"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </span>
            ) : null}
          </>,
        )
      ) : (
        <div className="flex h-full min-h-[84px] w-full items-center justify-center bg-[#F5F5F5]">
          <ImageOff className="h-6 w-6 text-[#C7C7C7]" />
        </div>
      )}
      <span className="pc-veil" />
      <span className="pc-shine" />
      {badge && (
        <span className="pc-badge" style={badge.style}>
          {badge.text}
        </span>
      )}
      {!preview && !isList ? (
        <button
          type="button"
          onClick={onFavorite}
          aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
          aria-pressed={isFav}
          data-on={isFav ? "1" : "0"}
          className="pc-fav"
          style={{ color: isFav ? "#E11D48" : "#111" }}
        >
          <Heart className="h-4 w-4" fill={isFav ? "currentColor" : "none"} strokeWidth={2.2} />
          <span className="sb-burst" />
        </button>
      ) : null}
      {canBuy && !preview && !isList ? (
        <button
          type="button"
          onClick={addToCart}
          aria-label="Ajouter au panier"
          data-done={added ? "1" : "0"}
          key={added}
          className="pc-quick"
          style={{ background: theme.primary, color: contrastText(theme.primary) }}
        >
          {added ? (
            <Check className="h-4 w-4" strokeWidth={3} />
          ) : (
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} />
          )}
          <span className="sb-ripple" />
        </button>
      ) : null}
      {soldOut && <div className="absolute inset-0 z-[2] bg-white/45" />}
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
          className={`pc-price font-extrabold ${isList ? "text-[13.5px]" : "text-[13.5px]"}`}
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
      ref={revealRef}
      data-in={shown || preview ? "1" : "0"}
      data-swap={second && !isList ? "1" : "0"}
      className={`pc group overflow-hidden ${isList ? "flex items-stretch" : ""}`}
      style={{
        border: `1px solid ${theme.primary}1A`,
        "--pc-i": Math.min(index % 8, 7),
        "--pc-glow": `${theme.primary}55`,
      }}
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
          {media}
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
          {waHref && !soldOut ? (
            <div className="px-2.5 pb-2.5">
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                onClick={onTrack?.("produit_whatsapp")}
                className="pc-cta flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl px-2 text-[11px] font-bold transition-transform active:scale-[0.97]"
                style={{ color: "#128C7E", background: "#25D36614" }}
              >
                <PlatformIcon name="whatsapp" className="h-3.5 w-3.5" />
                <span className="truncate">{ctaLabel}</span>
              </a>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

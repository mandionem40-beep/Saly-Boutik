import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, PackageX, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/hooks/use-cart";
import { formatMoney } from "@/lib/currencies";
import { activityFor, priceLabel, waCtaLabel } from "@/lib/activity-config";
import { businessWhatsappHref, contrastText, discountPercent, productWhatsappHref } from "@/lib/business-page";
import { productUrlOf } from "@/lib/whatsapp-order";
import { sendEvent } from "@/lib/track";
import { pixelTrack } from "@/lib/meta-pixel";
import { flyToCart } from "@/lib/shop-motion";
import { dominantColor, productAmbient } from "@/lib/smart-palette";
import { optimizedImage } from "@/lib/image-url";
import LivingBackground from "./LivingBackground";
import BrandBand from "./BrandBand";
import BrandBadge from "./BrandBadge";
import BottomNav from "./BottomNav";
import PreviewBar from "./PreviewBar";
import MetaPixel from "./MetaPixel";
import ProductActions from "./ProductActions";
import DeliveryOfferBanner from "./DeliveryOfferBanner";
import ProductCard from "./ProductCard";
import ProductGallery from "./ProductGallery";
import ProductOptions from "./ProductOptions";
import ProductShare from "./ProductShare";
import PublicCart from "./PublicCart";
import { hasVariants, resolveVariant } from "@/lib/variants";
import ShopMapCard from "./ShopMapCard";
import StoreCard from "./StoreCard";

export default function ProductDetailView({ data }) {
  const { business, product, related = [] } = data;
  const theme = business.theme;
  const activity = business.activity || activityFor(business);
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [selection, setSelection] = useState({});
  const [customization, setCustomization] = useState("");
  const cart = useCart(business.slug);
  const galleryRef = useRef(null);
  const [photoColor, setPhotoColor] = useState("");

  // Variantes : prix, disponibilité et visuel suivent la sélection réelle.
  const variantsOn = hasVariants(product);
  const options = product.variant_options || [];
  const variant = resolveVariant({
    options,
    combinations: product.variant_combinations || [],
    selection,
    basePrice: product.price,
  });
  const custom = product.customization?.enabled ? product.customization : null;
  const missingCustom = custom?.required === true && !customization.trim();
  const needOptions = variantsOn && !variant.complete;
  const effectivePrice = variantsOn ? variant.price : product.price;
  const priced = { ...product, price: effectivePrice };
  const gallery = [...new Set([variant.image, product.image, ...(product.images || [])].filter(Boolean))];

  // Palette intelligente : l'ambiance de la fiche suit la couleur dominante de la photo.
  useEffect(() => {
    let alive = true;
    setPhotoColor("");
    dominantColor(product.image || (product.images || [])[0]).then((hex) => {
      if (alive) setPhotoColor(hex);
    });
    return () => {
      alive = false;
    };
  }, [product.image]); // eslint-disable-line react-hooks/exhaustive-deps
  const ambient = productAmbient(photoColor, theme.background);

  useEffect(() => {
    sendEvent({
      businessId: business.id,
      eventType: "product_view",
      productId: product.id,
      productName: product.name,
    });
    pixelTrack("ViewContent", {
      content_ids: [String(product.id)],
      content_name: product.name,
      content_type: "product",
      content_category: product.category || undefined,
      value: Number(product.price) || 0,
    });
  }, [business.id, product.id, product.name]); // eslint-disable-line react-hooks/exhaustive-deps

  const variantUnavailable = variantsOn && variant.complete && !variant.available;
  const soldOut = product.stock_status === "out_of_stock" || variantUnavailable;
  const canOrder = !soldOut && !needOptions && !missingCustom;
  const waHref = canOrder
    ? productWhatsappHref(business, product, quantity, {
        options: selection,
        customization,
        variantPrice: effectivePrice,
      })
    : "";
  const blockedLabel = needOptions
    ? "Choisis tes options"
    : missingCustom
    ? "Renseigne ta personnalisation"
    : "";
  const discount = product.old_price ? discountPercent(product.old_price, effectivePrice) : null;
  const canBuy = canOrder && !product.on_quote && Number.isFinite(Number(effectivePrice));
  const label = waCtaLabel(priced, activity);
  const stockLabel = soldOut
    ? "Indisponible"
    : variantsOn && variant.complete
    ? variant.statusLabel
    : "Disponible";
  const stockTone = soldOut
    ? { background: "#FEE2E2", color: "#991B1B" }
    : variant.status === "low_stock"
    ? { background: "#FEF3C7", color: "#92400E" }
    : variant.status === "on_order"
    ? { background: "#DBEAFE", color: "#1E40AF" }
    : { background: "#DCFCE7", color: "#166534" };

  const addToCart = () => {
    if (needOptions) {
      toast.error("Choisis tes options avant d'ajouter au panier.");
      return;
    }
    if (missingCustom) {
      toast.error("Renseigne ta personnalisation avant d'ajouter au panier.");
      return;
    }
    flyToCart(galleryRef.current, optimizedImage(variant.image || product.image || "", { width: 200 }));
    cart.add({
      productId: product.id,
      name: product.name,
      price: Number(effectivePrice),
      image: variant.image || product.image || "",
      details: [
        ...(product.details || []).filter((detail) => detail && detail.value),
        ...(variantsOn ? variant.details : []),
        ...(custom && customization.trim()
          ? [{ label: custom.label || "Personnalisation", value: customization.trim() }]
          : []),
      ],
      options: variantsOn ? selection : {},
      quantity,
    });
    setQuantity(1);
    toast.success(`${product.name} ajouté au panier`);
  };

  const onWhatsapp = () => {
    pixelTrack("Lead", { content_ids: [String(product.id)], content_name: product.name, value: (Number(effectivePrice) || 0) * quantity });
    pixelTrack("Contact", { content_name: product.name });
    return sendEvent({
      businessId: business.id,
      eventType: "product_whatsapp",
      productId: product.id,
      productName: product.name,
      target: "produit_whatsapp",
    });
  };

  const share = async () => {
    const url = productUrlOf(business, product);
    if (!url) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `${product.name} — ${business.name}`, url });
        return;
      } catch {
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Lien du produit copié");
    } catch {
      toast.error("Copie impossible : utilisez « Copier le lien ».");
    }
  };

  const go = (key) => {
    if (key === "catalogue") {
      navigate({ to: "/b/$slug/catalogue", params: { slug: business.slug } });
      return;
    }
    if (key === "accueil") {
      navigate({ to: "/b/$slug", params: { slug: business.slug } });
      return;
    }
    if (key === "whatsapp") {
      const href = businessWhatsappHref(business);
      if (href) window.open(href, "_blank", "noopener,noreferrer");
      return;
    }
    navigate({ to: "/b/$slug/contact", params: { slug: business.slug } });
  };

  const badge = discount ? (
    <span
      className="absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-sm"
      style={{ background: theme.primary, color: contrastText(theme.primary) }}
    >
      PROMO -{discount}%
    </span>
  ) : product.is_new ? (
    <span className="absolute left-3 top-3 z-10 rounded-full bg-[#111] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm">
      Nouveau
    </span>
  ) : null;

  return (
    <div
      className={`relative isolate min-h-screen w-full overflow-x-clip ${business.auto_palette ? "sb-living-host" : ""}`}
      style={{ background: theme.background, color: theme.text }}
    >
      {business.auto_palette ? <LivingBackground theme={theme} extra={photoColor ? [photoColor] : []} /> : null}
      <div
        aria-hidden
        className="sb-ambient"
        style={{
          background: ambient
            ? `radial-gradient(60% 45% at 50% 18%, ${ambient.glow}, transparent 70%), linear-gradient(180deg, ${ambient.wash}, transparent 85%)`
            : "transparent",
        }}
      />
      <PreviewBar business={business} />
      <MetaPixel business={business} />
      <BrandBand slug={business.slug} nav={business.nav} active="catalogue" onSelect={go} />

      <div className="mx-auto w-full max-w-5xl px-4 pb-[calc(11rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 lg:max-w-6xl lg:px-8 lg:pb-16 lg:pt-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/b/$slug"
            params={{ slug: business.slug }}
            className="inline-flex min-h-9 min-w-0 items-center gap-1.5 rounded-full bg-white/80 px-3 text-[12.5px] font-semibold shadow-[0_10px_24px_-22px_rgba(17,17,17,0.8)] backdrop-blur"
            style={{ color: theme.text, border: `1px solid ${theme.primary}1F` }}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{business.name}</span>
          </Link>
          <button
            type="button"
            onClick={share}
            aria-label="Partager le produit"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_10px_24px_-22px_rgba(17,17,17,0.8)]"
            style={{ border: `1px solid ${theme.primary}1F`, color: theme.text }}
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-2 lg:gap-8">
          <div className="sb-rise min-w-0 lg:sticky lg:top-4 lg:self-start" style={{ "--d": 0 }}>
            <div
              ref={galleryRef}
              className="overflow-hidden rounded-[26px] bg-white transition-shadow duration-700"
              style={{
                boxShadow: ambient
                  ? `0 40px 70px -42px ${ambient.glow.replace(/[\d.]+\)$/, "0.9)")}, 0 28px 60px -40px rgba(17,17,17,0.6)`
                  : "0 28px 60px -40px rgba(17,17,17,0.9)",
              }}
            >
              <ProductGallery photos={gallery} alt={product.name} primary={theme.primary} overlay={badge} />
            </div>
          </div>

          <div className="min-w-0 space-y-3">
            <div
              className="sb-rise rounded-[22px] bg-white p-4 shadow-[0_18px_44px_-34px_rgba(17,17,17,0.8)]"
              style={{ border: `1px solid ${theme.primary}1F` }}
            >
              <div className="flex min-h-[22px] flex-wrap items-center gap-1.5">
                {product.category && (
                  <span
                    className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide"
                    style={{ background: `${theme.primary}14`, color: theme.primary }}
                  >
                    {product.category}
                  </span>
                )}
                <span
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10.5px] font-bold"
                  style={stockTone}
                >
                  {soldOut ? <PackageX className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                  {stockLabel}
                </span>
              </div>

              <h1 className="mt-2 break-words font-display text-[22px] font-extrabold leading-tight [overflow-wrap:anywhere] sm:text-[26px]">
                {product.name}
              </h1>

              <div className="mt-2.5 flex min-h-[32px] flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                <span className="max-w-full break-words font-display text-[24px] font-extrabold leading-none [overflow-wrap:anywhere] sm:text-[26px]" style={{ color: theme.primary }}>
                  {priceLabel(priced, business.currency)}
                </span>
                {product.old_price ? (
                  <span className="text-[12.5px] text-muted-foreground line-through">
                    {formatMoney(product.old_price, business.currency)}
                  </span>
                ) : null}
                {product.duration ? (
                  <span className="text-[12px] text-muted-foreground">· {product.duration}</span>
                ) : null}
              </div>

              <DeliveryOfferBanner offer={business.delivery_offer} theme={theme} variant="chip" className="mt-2.5" />

              {product.location ? (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: theme.primary }} />
                  <span className="truncate">{product.location}</span>
                </p>
              ) : null}

              <ProductOptions
                product={product}
                theme={theme}
                selection={selection}
                onSelect={(name, value) => setSelection((prev) => ({ ...prev, [name]: value }))}
                customization={customization}
                onCustomization={setCustomization}
              />

              <div className="hidden lg:block">
                <ProductActions
                  layout="inline"
                  waHref={waHref}
                  label={label}
                  soldOut={soldOut}
                  blockedLabel={blockedLabel}
                  canBuy={canBuy}
                  quantity={quantity}
                  setQuantity={setQuantity}
                  onAddToCart={addToCart}
                  onWhatsapp={onWhatsapp}
                  theme={theme}
                />
              </div>

              <div className="mt-3">
                <ProductShare business={business} product={product} theme={theme} />
              </div>
            </div>

            {product.description && (
              <div
                className="sb-rise rounded-[22px] bg-white p-4 shadow-[0_18px_44px_-34px_rgba(17,17,17,0.8)]"
                style={{ border: `1px solid ${theme.primary}1F`, "--d": 2 }}
              >
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">Description</p>
                <p className="mt-1.5 whitespace-pre-line break-words text-[13px] leading-relaxed [overflow-wrap:anywhere]" style={{ color: theme.text }}>
                  {product.description}
                </p>
              </div>
            )}

            {(product.details || []).length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {product.details.map((d) => (
                  <div
                    key={`${d.label}-${d.value}`}
                    className="rounded-2xl bg-white px-3 py-2.5 shadow-[0_14px_34px_-32px_rgba(17,17,17,0.9)]"
                    style={{ border: `1px solid ${theme.primary}1F` }}
                  >
                    <p className="text-[9.5px] uppercase tracking-wide text-muted-foreground">{d.label}</p>
                    <p className="mt-0.5 break-words text-[12.5px] font-semibold [overflow-wrap:anywhere]" style={{ color: theme.text }}>
                      {d.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {product.conditions && (
              <p className="whitespace-pre-line rounded-2xl bg-white/70 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
                {product.conditions}
              </p>
            )}

            {product.deposit ? (
              <p className="text-[11.5px] font-semibold" style={{ color: theme.text }}>
                Caution : {formatMoney(product.deposit, business.currency)}
              </p>
            ) : null}

            <StoreCard business={business} theme={theme} />

          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-7">
            <div className="mb-2.5 flex items-end justify-between gap-2">
              <h2 className="font-display text-[14.5px] font-extrabold">Vous aimerez aussi</h2>
              <Link
                to="/b/$slug/catalogue"
                params={{ slug: business.slug }}
                className="inline-flex items-center gap-1 text-[11.5px] font-bold"
                style={{ color: theme.primary }}
              >
                Tout voir <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5 [&>*]:min-w-0 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
              {related.map((p, i) => (
                <ProductCard key={p.id} index={i} product={p} business={business} theme={theme} />
              ))}
            </div>
          </section>
        )}

        <div className="mt-7">
          <ShopMapCard
            business={business}
            theme={theme}
            onTrack={() => sendEvent({ businessId: business.id, eventType: "click", target: "maps" })}
          />
        </div>

        <footer className="flex flex-col items-center gap-2 pb-2 pt-7 text-center">
          <BrandBadge style={{ borderColor: `${theme.text}22`, color: theme.text }} label="Page créée avec" />
          <p className="text-[11px] text-muted-foreground">Ta boutique en une page.</p>
        </footer>
      </div>

      <div className="sb-sticky fixed inset-x-0 bottom-[calc(66px+env(safe-area-inset-bottom))] z-40 px-3 pb-2 lg:hidden">
        <div className="mx-auto max-w-lg rounded-[22px] border border-black/[0.06] bg-white/95 p-2 shadow-[0_20px_44px_-16px_rgba(0,0,0,0.45)] ring-1 ring-black/[0.03] backdrop-blur-xl">
          <ProductActions
            waHref={waHref}
            label={label}
            soldOut={soldOut}
            blockedLabel={blockedLabel}
            canBuy={canBuy}
            quantity={quantity}
            setQuantity={setQuantity}
            onAddToCart={addToCart}
            onWhatsapp={onWhatsapp}
            theme={theme}
          />
        </div>
      </div>

      <PublicCart business={business} sheetOnly />

      <div className="fixed inset-x-0 bottom-0 z-40">
        <BottomNav nav={business.nav} active="catalogue" onSelect={go} />
      </div>
    </div>
  );
}

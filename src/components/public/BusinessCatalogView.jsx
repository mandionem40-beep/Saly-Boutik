import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, LayoutGrid, Search, ShoppingBag } from "lucide-react";
import { Image } from "@/components/ui/image";
import { iconForCategory } from "@/lib/category-icons";
import PreviewBar from "./PreviewBar";
import BrandBand from "./BrandBand";
import BottomNav from "./BottomNav";
import ProductCard from "./ProductCard";
import PublicCart from "./PublicCart";
import BrandBadge from "./BrandBadge";
import { businessWhatsappHref, contrastText } from "@/lib/business-page";
import { sendEvent } from "@/lib/track";

export default function BusinessCatalogView({ data, initialCategory }) {
  const { business, products } = data;
  const theme = business.theme;
  const navigate = useNavigate();
  const [category, setCategory] = useState(initialCategory || "all");
  const [search, setSearch] = useState("");
  const activity = business.activity || {};

  const categories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => p.category && set.add(p.category));
    return Array.from(set);
  }, [products]);

  const query = search.trim().toLowerCase();
  const list = products
    .filter((p) => (category === "all" ? true : p.category === category))
    .filter((p) =>
      !query ? true : [p.name, p.category, p.location, p.description].filter(Boolean).some((v) => String(v).toLowerCase().includes(query))
    );

  const display = business.display_mode || business.card_layout || "standard";
  const gridClass =
    display === "list"
      ? "mt-4 grid grid-cols-1 items-start gap-2.5"
      : display === "compact"
        ? "mt-4 grid grid-cols-2 items-start gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-5"
        : display === "gallery" || display === "premium"
          ? "mt-4 grid grid-cols-2 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3"
          : "mt-4 grid grid-cols-2 items-start gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4";

  const onSelect = (key) => {
    if (key === "catalogue") return;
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

  return (
    <div className="min-h-screen" style={{ background: theme.background, color: theme.text }}>
      <PreviewBar business={business} />
      <BrandBand slug={business.slug} />

      <div className="relative h-28 w-full overflow-hidden sm:h-32" style={{ background: theme.secondary }}>
        {business.cover_image && (
          <Image src={business.cover_image} alt="" fittingType="fill" className="h-full w-full" />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(to top, ${theme.background} 0%, ${theme.background}D9 16%, ${theme.background}33 58%, transparent 100%)`,
          }}
        />
        <button
          type="button"
          onClick={() => navigate({ to: "/b/$slug", params: { slug: business.slug } })}
          aria-label={`Retour à ${business.name}`}
          className="absolute left-3 top-2.5 z-10 inline-flex max-w-[70%] items-center gap-1.5 rounded-full bg-white/85 p-0.5 pr-2.5 text-left shadow-[0_6px_16px_-10px_rgba(0,0,0,0.7)] ring-1 ring-black/5 backdrop-blur-md transition-transform active:scale-95"
          style={{ color: theme.text }}
        >
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
            style={{ background: `${theme.primary}14`, color: theme.primary }}
          >
            <ArrowLeft className="h-3 w-3" />
          </span>
          <span className="truncate text-[11px] font-semibold">{business.name}</span>
        </button>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-36 sm:px-6">
        <div className="mt-3 flex items-center justify-between gap-2">
          <h1 className="font-display text-xl font-extrabold sm:text-2xl">
            {business.catalog_title || business.section_label || "Nos contenus"}
          </h1>
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-bold"
            style={{ background: `${theme.primary}14`, color: theme.primary }}
          >
            {products.length} {activity.noun || "éléments"}
          </span>
        </div>

        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher…"
            className="min-h-10 w-full rounded-full border bg-white pl-9 pr-3 text-[13px] outline-none"
            style={{ borderColor: `${theme.primary}26`, color: theme.text }}
          />
        </div>

        {categories.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {["all", ...categories].map((c) => {
              const isActive = category === c;
              const Icon = c === "all" ? LayoutGrid : iconForCategory(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors"
                  style={
                    isActive
                      ? { background: theme.primary, color: contrastText(theme.primary) }
                      : { background: "#FFFFFF", color: theme.text, border: `1px solid ${theme.primary}26` }
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {c === "all" ? "Tout" : c}
                </button>
              );
            })}
          </div>
        )}

        {list.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E5E7EB] bg-white/60 py-10 text-center">
            <ShoppingBag className="h-7 w-7 text-[#C7C7C7]" />
            <p className="text-[13px] text-muted-foreground">
              {query ? "Aucun résultat pour cette recherche." : `Aucun contenu dans cette catégorie.`}
            </p>
          </div>
        ) : (
          <div className={gridClass}>
            {list.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                business={business}
                theme={theme}
                onTrack={(kind) => () =>
                  sendEvent({
                    businessId: business.id,
                    eventType: kind === "produit_whatsapp" ? "product_whatsapp" : "product_view",
                    productId: p.id,
                    productName: p.name,
                    target: kind,
                  })
                }
              />
            ))}
          </div>
        )}

        <footer className="flex flex-col items-center gap-2 pb-4 pt-8 text-center">
          <BrandBadge style={{ borderColor: `${theme.text}22`, color: theme.text }} label="Page créée avec" />
          <p className="text-[11px] text-muted-foreground">Ta boutique en une page.</p>
        </footer>
      </div>

      <PublicCart business={business} />

      <div className="fixed inset-x-0 bottom-0 z-40">
        <BottomNav nav={business.nav} active="catalogue" onSelect={onSelect} />
      </div>
    </div>
  );
}

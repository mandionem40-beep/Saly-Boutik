import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Download, Info, MapPin, Percent, Sparkles, Store, LayoutGrid, Zap } from "lucide-react";
import { Image } from "@/components/ui/image";
import { sendEvent } from "@/lib/track";
import { businessWhatsappHref } from "@/lib/business-page";
import { registerOfflineCache } from "@/lib/offline-cache";
import { downloadVCard } from "@/lib/vcard";
import BrandBand from "./BrandBand";
import PreviewBar from "./PreviewBar";
import MetaPixel from "./MetaPixel";
import LivingBackground from "./LivingBackground";
import BottomNav from "./BottomNav";
import PublicCart from "./PublicCart";
import SocialLinks from "./SocialLinks";
import HoursCard from "./HoursCard";
import PracticalInfo from "./PracticalInfo";
import ProductCard from "./ProductCard";
import PromotionCard from "./PromotionCard";
import Banner from "./Banner";
import IdentityCard from "./IdentityCard";
import CategoryStrip from "./CategoryStrip";
import StoriesStrip from "./StoriesStrip";
import WhatsappCta from "./WhatsappCta";
import ReviewsSection from "./ReviewsSection";
import ShopMapCard from "./ShopMapCard";
import BrandBadge from "./BrandBadge";

function SectionTitle({ title, icon: Icon, theme, action }) {
  return (
    <div className="mb-3.5 flex items-end justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9"
          style={{ background: `${theme.primary}14`, color: theme.primary }}
        >
          <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
        </span>
        <h2 className="truncate font-display text-[15px] font-extrabold sm:text-[17px]" style={{ color: theme.text }}>
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export default function BusinessPageView({ data, preview = false }) {
  const { business, products = [], promotions = [], updates = [], stories = [] } = data;
  const theme = business.theme;
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState("accueil");

  useEffect(() => {
    if (preview) return;
    registerOfflineCache();
    sendEvent({ businessId: business.id, eventType: "page_view" });
  }, [business.id, preview]);

  const track = (target) => () => {
    if (preview) return;
    sendEvent({ businessId: business.id, eventType: "click", target });
  };

  const productTrack = (product) => (kind) => () => {
    if (preview) return;
    sendEvent({
      businessId: business.id,
      eventType: kind === "produit_whatsapp" ? "product_whatsapp" : "product_view",
      productId: product.id,
      productName: product.name,
      target: kind,
    });
  };

  const sections = business.sections || [];
  const has = (key) => sections.some((s) => s.key === key);
  const heading = (key, fallback) => sections.find((s) => s.key === key)?.title || fallback;

  const newProducts = products.filter((p) => p.is_new);
  const waHref = businessWhatsappHref(business);

  const categoryItems = (business.category_items?.length
    ? business.category_items
    : (business.categories?.length
        ? business.categories
        : Array.from(new Set(products.map((p) => p.category).filter(Boolean)))
      ).map((name) => ({ name, image: "" }))
  ).slice(0, 8);
  const categories = categoryItems.map((c) => c.name);

  const featured = [...products].sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));

  const scrollTo = (id) => {
    if (typeof document === "undefined") return;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const go = (key) => {
    setActiveNav(key);
    if (key === "catalogue") {
      if (preview) {
        scrollTo("catalogue");
        return;
      }
      navigate({ to: "/b/$slug/catalogue", params: { slug: business.slug } });
      return;
    }
    if (key === "accueil") {
      scrollTo("top");
      return;
    }
    if (key === "whatsapp") {
      track("whatsapp")();
      if (preview || !waHref) {
        scrollTo("whatsapp");
        return;
      }
      window.open(waHref, "_blank", "noopener,noreferrer");
      return;
    }
    if (preview) {
      scrollTo("contact");
      return;
    }
    navigate({ to: "/b/$slug/contact", params: { slug: business.slug } });
  };

  const openCategory = (name) => {
    if (preview) {
      scrollTo("catalogue");
      return;
    }
    sendEvent({ businessId: business.id, eventType: "click", target: `categorie:${name}` });
    navigate({
      to: "/b/$slug/catalogue",
      params: { slug: business.slug },
      search: { categorie: name },
    });
  };

  const activity = business.activity || {};
  const seeAll = (sectionKey) =>
    preview ? null : (
      <Link
        to="/b/$slug/catalogue"
        params={{ slug: business.slug }}
        onClick={track(`voir-tout:${sectionKey}`)}
        className="mb-3 inline-flex shrink-0 items-center gap-1 text-[12px] font-bold transition-transform active:scale-95"
        style={{ color: theme.primary }}
      >
        {activity.cta_label || "Voir tout"}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    );

  const cardLayout = business.display_mode || business.card_layout || "standard";
  const gridClass =
    cardLayout === "list"
      ? "grid grid-cols-1 items-start gap-2.5"
      : cardLayout === "compact"
        ? "grid grid-cols-2 items-start gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-5"
        : cardLayout === "gallery" || cardLayout === "premium"
          ? "grid grid-cols-2 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3"
          : "grid grid-cols-2 items-start gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4";

  const renderSection = (key) => {
    if (key === "stories") {
      if (!stories.length) return null;
      return (
        <section key={key} id="stories" className="scroll-mt-24">
          <SectionTitle title={heading("stories", "Stories & offres flash")} icon={Zap} theme={theme} />
          <StoriesStrip stories={stories} business={business} theme={theme} preview={preview} />
        </section>
      );
    }

    if (key === "links") {
      if (!business.links?.length) return null;
      return (
        <section key={key} id="contact" className="scroll-mt-24">
          <SectionTitle title={heading("links", "Suivez-nous")} icon={Sparkles} theme={theme} />
          <SocialLinks
            links={business.links}
            business={business}
            theme={theme}
            variant={business.social_style === "list" ? "list" : "grid"}
            onTrack={track}
          />
        </section>
      );
    }

    if (key === "categories") {
      if (!categories.length) return null;
      return (
        <section key={key} id="categories" className="scroll-mt-24">
          <SectionTitle
            title={heading("categories", "Nos catégories")}
            icon={LayoutGrid}
            theme={theme}
            action={seeAll("categories")}
          />
          <CategoryStrip
            categories={categories}
            items={categoryItems}
            theme={theme}
            layout={business.category_layout || "square"}
            onSelect={openCategory}
          />
        </section>
      );
    }

    if (key === "nouveautes") {
      if (!updates.length && !newProducts.length) return null;
      return (
        <section key={key} id="nouveautes" className="scroll-mt-24">
          <SectionTitle title={heading("nouveautes", "Nos nouveautés")} icon={Sparkles} theme={theme} />
          {updates.length > 0 && (
            <div className="mb-3 space-y-2.5">
              {updates.slice(0, 3).map((u) => (
                <article
                  key={u.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
                  style={{ border: `1px solid ${theme.primary}1F` }}
                >
                  {u.image && (
                    <Image
                      src={u.image}
                      alt={u.title}
                      fittingType="fill"
                      loading="lazy"
                      className="h-32 w-full"
                    />
                  )}
                  <div className="p-3.5">
                    <p className="text-[13px] font-bold" style={{ color: theme.text }}>
                      {u.title}
                    </p>
                    {u.body && <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{u.body}</p>}
                  </div>
                </article>
              ))}
            </div>
          )}
          {newProducts.length > 0 && (
            <div className={gridClass}>
              {newProducts.slice(0, 3).map((p, i) => (
                <ProductCard
                  index={i}
                  key={p.id}
                  product={p}
                  business={business}
                  theme={theme}
                  preview={preview}
                  onTrack={productTrack(p)}
                />
              ))}
            </div>
          )}
        </section>
      );
    }

    if (key === "catalogue") {
      if (!products.length) return null;
      return (
        <section key={key} id="catalogue" className="scroll-mt-24">
          <SectionTitle
            title={heading("catalogue", business.catalog_title || business.section_label || "Nos produits phares")}
            icon={Store}
            theme={theme}
            action={seeAll("catalogue")}
          />
          <div className={gridClass}>
            {featured.slice(0, 6).map((p, i) => (
              <ProductCard
                index={i}
                key={p.id}
                product={p}
                business={business}
                theme={theme}
                preview={preview}
                onTrack={productTrack(p)}
              />
            ))}
          </div>
        </section>
      );
    }

    if (key === "promotions") {
      if (!promotions.length) return null;
      return (
        <section key={key} id="promotions" className="scroll-mt-24">
          <SectionTitle title={heading("promotions", "Nos promotions")} icon={Percent} theme={theme} />
          <div className="space-y-2.5">
            {promotions.map((p) => (
              <PromotionCard
                key={p.id}
                promotion={p}
                business={business}
                theme={theme}
                preview={preview}
                onTrack={track}
              />
            ))}
          </div>
        </section>
      );
    }

    if (key === "whatsapp") {
      if (!waHref) return null;
      return (
        <section key={key} id="whatsapp" className="scroll-mt-24">
          <WhatsappCta business={business} theme={theme} onTrack={track("whatsapp")} />
        </section>
      );
    }

    if (key === "about") {
      if (!business.description && !business.address) return null;
      return (
        <section key={key} id="a-propos" className="scroll-mt-24">
          <SectionTitle title={heading("about", "À propos")} icon={Store} theme={theme} />
          <div
            className="rounded-2xl bg-white p-4 shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
            style={{ border: `1px solid ${theme.primary}1F` }}
          >
            {business.description && (
              <p className="text-[13px] leading-relaxed" style={{ color: theme.text }}>
                {business.description}
              </p>
            )}
            {business.address && (
              <p className="mt-3 flex items-start gap-1.5 text-[12px] text-muted-foreground">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: theme.primary }} />
                {business.address}
              </p>
            )}
          </div>
        </section>
      );
    }

    if (key === "hours") {
      if (!business.always_open && !business.hours_config?.length && !business.hours) return null;
      return (
        <section key={key} id="horaires" className="scroll-mt-24">
          {business.always_open || business.hours_config?.length ? (
            <HoursCard
              config={business.hours_config}
              timezone={business.timezone}
              theme={theme}
              alwaysOpen={business.always_open === true}
            />
          ) : (
            <div
              className="rounded-2xl bg-white px-4 py-3 text-[12px] font-medium shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
              style={{ border: `1px solid ${theme.primary}1F`, color: theme.text }}
            >
              {business.hours}
            </div>
          )}
        </section>
      );
    }

    if (key === "location") {
      return (
        <section key={key} id="localisation" className="scroll-mt-24">
          <SectionTitle title={heading("location", "Nous trouver")} icon={MapPin} theme={theme} />
          <ShopMapCard business={business} theme={theme} onTrack={track("maps")} />
        </section>
      );
    }

    if (key === "infos") {
      if (!business.address && !business.phone && !business.whatsapp && !business.hours_config?.length) return null;
      return (
        <section key={key} id="infos" className="scroll-mt-24">
          <SectionTitle title={heading("infos", "Informations pratiques")} icon={Info} theme={theme} />
          <PracticalInfo
            business={business}
            theme={theme}
            onTrackMaps={track("maps")}
            onSaveContact={
              business.phone || business.whatsapp
                ? () => {
                    track("vcard")();
                    downloadVCard(business);
                  }
                : null
            }
          />
        </section>
      );
    }

    if (key === "vcard") {
      if (!business.phone && !business.whatsapp) return null;
      return (
        <section key={key}>
          <button
            type="button"
            onClick={() => {
              track("vcard")();
              downloadVCard(business);
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-[13px] font-bold shadow-sm transition-transform active:scale-[0.99]"
            style={{
              background: `${theme.button_color}12`,
              color: theme.button_color,
              border: `1px solid ${theme.button_color}33`,
            }}
          >
            <Download className="h-4 w-4" />
            Enregistrer ce contact
          </button>
        </section>
      );
    }

    return null;
  };

  const content = sections.filter((s) => s.key !== "banner");

  return (
    <div
      className={`min-h-screen ${business.auto_palette ? "sb-living-host" : ""}`}
      style={{ background: theme.background, color: theme.text }}
    >
      {business.auto_palette ? <LivingBackground theme={theme} /> : null}
      <div id="top" />
      <PreviewBar business={business} />
      <MetaPixel business={business} />
      <BrandBand slug={business.slug} showCart={!preview} />

      {has("banner") && <Banner business={business} theme={theme} />}

      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <IdentityCard business={business} theme={theme} overlap={has("banner")} />

        <div className={`mt-5 space-y-6 sm:mt-7 sm:space-y-8 ${preview ? "pb-3" : "pb-8"}`}>
          {content.map((section, index) => {
            const node = renderSection(section.key);
            if (!node) return null;
            return (
              <div key={section.key} className="reveal" style={{ animationDelay: `${Math.min(index * 55, 330)}ms` }}>
                {node}
              </div>
            );
          })}
        </div>

        <div className={`mt-6 sm:mt-8 ${preview ? "pb-3" : "pb-8"}`}>
          <ReviewsSection business={business} theme={theme} preview={preview} />
        </div>

        <footer className={`flex flex-col items-center gap-1.5 pt-2 text-center ${preview ? "pb-4" : "pb-32"}`}>
          <BrandBadge style={{ borderColor: `${theme.text}22`, color: theme.text }} />
          <p className="text-[11px] text-muted-foreground">Un scan, toutes vos connexions.</p>
        </footer>
      </div>

      {!preview ? <PublicCart business={business} /> : null}

      {preview ? (
        <div className="sticky bottom-0 z-40">
          <BottomNav nav={business.nav} active={activeNav} onSelect={go} />
        </div>
      ) : (
        <div className="fixed inset-x-0 bottom-0 z-40">
          <BottomNav nav={business.nav} active={activeNav} onSelect={go} />
        </div>
      )}
    </div>
  );
}

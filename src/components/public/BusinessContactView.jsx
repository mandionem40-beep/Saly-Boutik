import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Clock, Info, MapPin, Sparkles } from "lucide-react";
import { Image } from "@/components/ui/image";
import { businessWhatsappHref, linkHref } from "@/lib/business-page";
import { platformKey } from "@/lib/platforms";
import { downloadVCard } from "@/lib/vcard";
import { sendEvent } from "@/lib/track";
import BrandBand from "./BrandBand";
import PublicCart from "./PublicCart";
import PreviewBar from "./PreviewBar";
import MetaPixel from "./MetaPixel";
import BottomNav from "./BottomNav";
import SocialLinks from "./SocialLinks";
import HoursCard from "./HoursCard";
import PracticalInfo from "./PracticalInfo";
import ShopMapCard from "./ShopMapCard";
import BrandBadge from "./BrandBadge";
import PlatformIcon from "./PlatformIcon";

const QUICK_KEYS = ["whatsapp", "whatsapp_business", "phone", "email", "maps"];

function SectionTitle({ title, icon: Icon, theme }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
        style={{ background: `${theme.primary}14`, color: theme.primary }}
      >
        <Icon className="h-4 w-4" />
      </span>
      <h2 className="truncate font-display text-[15px] font-extrabold sm:text-[17px]" style={{ color: theme.text }}>
        {title}
      </h2>
    </div>
  );
}

/** Page contact d'un commerce : tous les moyens de contact, l'adresse et les informations. */
export default function BusinessContactView({ data }) {
  const { business } = data;
  const theme = business.theme;
  const navigate = useNavigate();

  const track = (target) => () => sendEvent({ businessId: business.id, eventType: "click", target });

  const waNumber = business.whatsapp_enabled === false ? "" : business.whatsapp || business.phone;
  const waHref = waNumber ? linkHref({ url: waNumber, platform: "whatsapp" }, business) : "";
  const telHref = business.phone ? `tel:${String(business.phone).replace(/[^\d+]/g, "")}` : "";
  const mailHref = business.email ? `mailto:${business.email}` : "";
  const mapsHref =
    business.maps_url ||
    (business.address ? `https://maps.google.com/?q=${encodeURIComponent(business.address)}` : "");

  const quick = [
    waHref && { key: "whatsapp", label: "WhatsApp", value: "Discuter maintenant", href: waHref, external: true },
    telHref && { key: "phone", label: "Téléphone", value: business.phone, href: telHref },
    mailHref && { key: "email", label: "Email", value: business.email, href: mailHref },
    mapsHref && { key: "maps", label: "Itinéraire", value: business.city || "Ouvrir la carte", href: mapsHref, external: true },
  ].filter(Boolean);

  const otherLinks = (business.links || []).filter((l) => !QUICK_KEYS.includes(platformKey(l)));

  const onSelect = (key) => {
    if (key === "contact") {
      document.getElementById("top")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (key === "catalogue") {
      navigate({ to: "/b/$slug/catalogue", params: { slug: business.slug } });
      return;
    }
    if (key === "whatsapp") {
      const href = businessWhatsappHref(business);
      if (href) window.open(href, "_blank", "noopener,noreferrer");
      return;
    }
    navigate({ to: "/b/$slug", params: { slug: business.slug } });
  };

  const hasHours = business.always_open || business.hours_config?.length || business.hours;

  return (
    <div id="top" className="min-h-screen" style={{ background: theme.background, color: theme.text }}>
      <PreviewBar business={business} />
      <MetaPixel business={business} />
      <BrandBand slug={business.slug} nav={business.nav} active="contact" onSelect={onSelect} />

      <div className="mx-auto max-w-2xl px-4 pb-28 sm:px-6 lg:max-w-3xl lg:pb-16">
        <div className="flex items-center gap-2 pt-3">
          <button
            type="button"
            onClick={() => navigate({ to: "/b/$slug", params: { slug: business.slug } })}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12px] font-semibold shadow-[0_14px_30px_-24px_rgba(17,17,17,0.85)]"
            style={{ color: theme.text }}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Retour
          </button>
          <span
            className="ml-auto rounded-full px-2.5 py-1 text-[11px] font-bold"
            style={{ background: `${theme.primary}14`, color: theme.primary }}
          >
            Contact
          </span>
        </div>

        <div
          className="mt-3 flex items-center gap-3 rounded-3xl bg-white p-3.5 shadow-[0_18px_44px_-30px_rgba(17,17,17,0.75)]"
          style={{ border: `1px solid ${theme.primary}1F` }}
        >
          {business.logo ? (
            <Image
              src={business.logo}
              alt={business.name}
              fittingType="fill"
              className="h-14 w-14 shrink-0 rounded-2xl sm:h-16 sm:w-16"
            />
          ) : (
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-display text-xl font-extrabold sm:h-16 sm:w-16"
              style={{ background: `${theme.primary}14`, color: theme.primary }}
            >
              {(business.name || "S").slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-extrabold leading-tight sm:text-xl">{business.name}</h1>
            {business.tagline && (
              <p className="mt-0.5 line-clamp-2 text-[12px] text-muted-foreground">{business.tagline}</p>
            )}
            {(business.city || business.address) && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                <MapPin className="h-3 w-3 shrink-0" style={{ color: theme.primary }} />
                <span className="truncate">{business.city || business.address}</span>
              </p>
            )}
          </div>
        </div>

        {quick.length > 0 && (
          <section className="mt-5">
            <SectionTitle title="Nous contacter" icon={Sparkles} theme={theme} />
            <div className="grid grid-cols-2 gap-2.5">
              {quick.map((q) => (
                <a
                  key={q.key}
                  href={q.href}
                  target={q.external ? "_blank" : undefined}
                  rel={q.external ? "noreferrer" : undefined}
                  onClick={track(q.key)}
                  className="flex min-h-[74px] items-center gap-2.5 rounded-2xl bg-white p-3 shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)] transition-transform active:scale-[0.98]"
                  style={{ border: `1px solid ${theme.primary}1F` }}
                >
                  <PlatformIcon name={q.key} className="h-8 w-8 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-bold" style={{ color: theme.text }}>
                      {q.label}
                    </span>
                    <span className="block truncate text-[10.5px] text-muted-foreground">{q.value}</span>
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="mt-6">
          <SectionTitle title="Nous trouver" icon={MapPin} theme={theme} />
          <ShopMapCard business={business} theme={theme} onTrack={track("maps")} />
        </section>

        {otherLinks.length > 0 && (
          <section className="mt-6">
            <SectionTitle title="Nos réseaux et liens" icon={Sparkles} theme={theme} />
            <SocialLinks links={otherLinks} business={business} theme={theme} variant="list" onTrack={track} />
          </section>
        )}

        <section className="mt-6">
          <SectionTitle title="Informations pratiques" icon={Info} theme={theme} />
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

        {hasHours && (
          <section className="mt-6">
            <SectionTitle title="Horaires d'ouverture" icon={Clock} theme={theme} />
            {business.always_open || business.hours_config?.length ? (
              <HoursCard
                config={business.hours_config}
                timezone={business.timezone}
                theme={theme}
                alwaysOpen={business.always_open === true}
              />
            ) : (
              <div
                className="rounded-2xl bg-white px-4 py-3 text-[12.5px] font-medium shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
                style={{ border: `1px solid ${theme.primary}1F`, color: theme.text }}
              >
                {business.hours}
              </div>
            )}
          </section>
        )}

        {business.description && (
          <section className="mt-6">
            <SectionTitle title="À propos" icon={Info} theme={theme} />
            <div
              className="rounded-2xl bg-white p-4 shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
              style={{ border: `1px solid ${theme.primary}1F` }}
            >
              <p className="text-[13px] leading-relaxed" style={{ color: theme.text }}>
                {business.description}
              </p>
            </div>
          </section>
        )}

        <footer className="flex flex-col items-center gap-2 pb-4 pt-8 text-center">
          <BrandBadge style={{ borderColor: `${theme.text}22`, color: theme.text }} label="Page créée avec" />
          <p className="text-[11px] text-muted-foreground">Ta boutique en une page.</p>
        </footer>
      </div>

      <PublicCart business={business} sheetOnly />

      <div className="fixed inset-x-0 bottom-0 z-40">
        <BottomNav nav={business.nav} active="contact" onSelect={onSelect} />
      </div>
    </div>
  );
}

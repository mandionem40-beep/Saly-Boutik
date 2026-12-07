import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, Store } from "lucide-react";
import { Image } from "@/components/ui/image";
import { businessWhatsappHref } from "@/lib/business-page";
import PlatformIcon from "./PlatformIcon";

/** Bloc boutique de la fiche produit : identité, localisation et accès. */
export default function StoreCard({ business, theme }) {
  const primary = theme?.primary || "#E5242A";
  const waHref = businessWhatsappHref(business);
  const place = [business.city, business.address].filter(Boolean).join(" · ");

  return (
    <section
      className="mt-5 rounded-2xl bg-white p-3.5"
      style={{ border: `1px solid ${primary}1F` }}
    >
      <div className="flex items-center gap-3">
        <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F5F5F5]">
          {business.logo ? (
            <Image src={business.logo} alt={business.name} fittingType="fill" className="h-full w-full" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[#B8B8B8]">
              <Store className="h-5 w-5" />
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-[13.5px] font-extrabold" style={{ color: theme?.text || "#111" }}>
            {business.name}
            {business.verified ? <BadgeCheck className="h-3.5 w-3.5" style={{ color: primary }} /> : null}
          </p>
          {place ? (
            <p className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0" /> {place}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <Link
          to="/b/$slug"
          params={{ slug: business.slug }}
          className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-bold"
          style={{ borderColor: `${primary}33`, color: theme?.text || "#111" }}
        >
          <Store className="h-3.5 w-3.5" /> Voir la boutique
        </Link>
        {waHref ? (
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-bold"
            style={{ borderColor: "#25D36666", color: "#128C7E" }}
          >
            <PlatformIcon name="whatsapp" className="h-3.5 w-3.5" /> Contacter
          </a>
        ) : business.phone ? (
          <a
            href={`tel:${String(business.phone).replace(/\s/g, "")}`}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-bold"
            style={{ borderColor: `${primary}33`, color: theme?.text || "#111" }}
          >
            <PlatformIcon name="whatsapp" className="h-3.5 w-3.5" /> Appeler
          </a>
        ) : null}
      </div>
    </section>
  );
}

import { MapPin, Navigation } from "lucide-react";
import { mapsPosition } from "@/lib/dakar-map";

/**
 * Bloc « Nous trouver » : adresse du commerce et accès direct à l'itinéraire
 * Google Maps du commerçant (aucune carte intégrée).
 */
export default function ShopLocationCard({ business, theme, compact = false, onTrack }) {
  const position = mapsPosition(business);
  const label = business.address || business.city || position.area || "Dakar";
  const query = business.address || business.city || `${business.name} Dakar`;
  const mapsHref = business.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return (
    <a
      href={mapsHref}
      target="_blank"
      rel="noreferrer"
      onClick={onTrack}
      className={`group flex items-center gap-3 rounded-2xl bg-white shadow-[0_18px_44px_-34px_rgba(17,17,17,0.75)] transition-transform active:scale-[0.995] ${
        compact ? "p-3" : "p-4"
      }`}
      style={{ border: `1px solid ${theme.primary}1F` }}
    >
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
        style={{ background: `${theme.primary}14`, color: theme.primary }}
      >
        <MapPin className="h-5 w-5" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-bold" style={{ color: theme.text }}>
          {position.area || "Dakar"}
        </span>
        <span className="block truncate text-[11.5px] text-muted-foreground">{label}</span>
        <span className="block truncate text-[10.5px] text-muted-foreground">
          {business.city || "Dakar, Sénégal"}
        </span>
      </span>

      <span
        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[11.5px] font-bold text-white transition-transform group-hover:-translate-y-0.5"
        style={{ background: theme.primary }}
      >
        <Navigation className="h-3.5 w-3.5" /> Itinéraire
      </span>
    </a>
  );
}

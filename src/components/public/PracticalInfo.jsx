import { Clock, Download, MapPin, Phone } from "lucide-react";
import { openState } from "@/lib/hours";

/** Bloc « Informations pratiques » : adresse, téléphone, horaires du jour, fiche contact. */
export default function PracticalInfo({ business, theme, onSaveContact, onTrackMaps }) {
  const state =
    business.always_open || business.hours_config?.length
      ? openState(business.hours_config, business.timezone, business.always_open === true)
      : null;
  const phone = business.phone || business.whatsapp;
  const digits = phone ? String(phone).replace(/[^\d+]/g, "") : "";
  const mapsHref =
    business.maps_url ||
    (business.address ? `https://maps.google.com/?q=${encodeURIComponent(business.address)}` : null);

  const items = [];
  if (business.address) {
    items.push({
      key: "address",
      icon: MapPin,
      title: business.address,
      sub: business.city || "Voir l'itinéraire",
      href: mapsHref,
      onClick: onTrackMaps,
      external: true,
    });
  }
  if (phone) {
    items.push({ key: "phone", icon: Phone, title: phone, sub: "Appeler le commerce", href: `tel:${digits}` });
  }
  if (state) {
    items.push({
      key: "hours",
      icon: Clock,
      title: state.todayText,
      sub: state.open ? "Ouvert actuellement" : state.label,
    });
  }

  if (!items.length) return null;

  return (
    <div
      className="overflow-hidden rounded-2xl bg-white shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
      style={{ border: `1px solid ${theme.primary}1F` }}
    >
      <ul className="divide-y divide-[#F1F2F4]">
        {items.map(({ key, icon: Icon, title, sub, href, onClick, external }) => {
          const body = (
            <>
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: `${theme.primary}14`, color: theme.primary }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold" style={{ color: theme.text }}>
                  {title}
                </span>
                {sub && <span className="block truncate text-[11px] text-muted-foreground">{sub}</span>}
              </span>
            </>
          );

          return (
            <li key={key}>
              {href ? (
                <a
                  href={href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noreferrer" : undefined}
                  onClick={onClick}
                  className="flex min-h-[52px] items-center gap-3 px-3.5 py-2.5 transition-colors active:bg-black/[0.03]"
                >
                  {body}
                </a>
              ) : (
                <div className="flex min-h-[52px] items-center gap-3 px-3.5 py-2.5">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      {onSaveContact && (
        <button
          type="button"
          onClick={onSaveContact}
          className="flex min-h-11 w-full items-center justify-center gap-2 border-t border-[#F1F2F4] text-[12.5px] font-bold transition-colors active:bg-black/[0.03]"
          style={{ color: theme.primary }}
        >
          <Download className="h-4 w-4" /> Enregistrer ce contact
        </button>
      )}
    </div>
  );
}

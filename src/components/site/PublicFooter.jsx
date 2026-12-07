import { Link } from "@tanstack/react-router";
import { Mail, MapPin, Phone } from "lucide-react";
import Logo from "@/components/site/Logo";
import PlatformIcon, { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { BRAND } from "@/lib/brand";

const NAV = [
  { label: "Fonctionnalités", href: "#fonctionnalites" },
  { label: "Comment ça marche", href: "#etapes" },
  { label: "Offres", href: "#offres" },
  { label: "Démo", href: "#demo" },
  { label: "FAQ", href: "#faq" },
];

const SOCIALS = [
  { key: "whatsapp", field: "whatsapp", href: (v) => `https://wa.me/${String(v).replace(/\D/g, "")}`, label: "WhatsApp" },
  { key: "instagram", field: "instagram", href: (v) => v, label: "Instagram" },
  { key: "facebook", field: "facebook", href: (v) => v, label: "Facebook" },
  { key: "tiktok", field: "tiktok", href: (v) => v, label: "TikTok" },
];

export default function PublicFooter({ settings }) {
  const phone = settings?.phone;
  const whatsapp = settings?.whatsapp;
  const email = settings?.email;
  const address = settings?.address;
  const socials = SOCIALS.filter((s) => settings?.[s.field]);

  return (
    <footer id="contact" className="mt-16 bg-[#111111] pb-24 text-white md:pb-0">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo light withSlogan to={null} />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
              {BRAND.name} réunit tes produits, tes prix, tes contacts et tes réseaux sociaux sur une seule page,
              accessible par un lien et un QR code.
            </p>
            {socials.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {socials.map(({ key, field, href, label }) => (
                  <a
                    key={key}
                    href={href(settings[field])}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/20"
                  >
                    <PlatformIcon name={key} className="h-5 w-5" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="font-display text-sm font-bold uppercase tracking-wider text-white/50">Navigation</p>
            <ul className="mt-4 space-y-2.5">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="text-sm text-white/75 transition-colors hover:text-white">
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link to="/creer" className="text-sm text-white/75 transition-colors hover:text-white">
                  Créer ma boutique
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-sm text-white/75 transition-colors hover:text-white">
                  Se connecter
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-display text-sm font-bold uppercase tracking-wider text-white/50">Contact</p>
            <ul className="mt-4 space-y-3 text-sm text-white/75">
              {phone && (
                <li className="flex items-start gap-2">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
                  <a href={`tel:${phone}`}>{phone}</a>
                </li>
              )}
              {whatsapp && (
                <li className="flex items-start gap-2">
                  <WhatsAppIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <a href={`https://wa.me/${String(whatsapp).replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
                    WhatsApp support
                  </a>
                </li>
              )}
              {email && (
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
                  <a href={`mailto:${email}`}>{email}</a>
                </li>
              )}
              {address && (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
                  <span>{address}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {BRAND.name} — {BRAND.slogan}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/mentions-legales" className="transition-colors hover:text-white">
              Mentions légales
            </Link>
            <Link to="/confidentialite" className="transition-colors hover:text-white">
              Confidentialité
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

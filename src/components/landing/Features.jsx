import {
  BadgePercent,
  BarChart3,
  Images,
  MapPin,
  Package,
  Palette,
  QrCode,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
  Tags,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import Reveal from "@/components/landing/Reveal";
import AnimatedHeading from "@/components/landing/AnimatedHeading";

const FEATURES = [
  {
    icon: Store,
    title: "Une boutique en une page",
    text: "Logo, présentation, contacts et réseaux sociaux réunis sur une seule page professionnelle.",
  },
  {
    icon: Package,
    title: "Catalogue de produits",
    text: "Noms, photos, prix et descriptions pour chaque article de ta boutique.",
  },
  {
    icon: Images,
    title: "Plusieurs photos par produit",
    text: "Jusqu'à 2 photos avec le forfait Gratuit, 3 en Starter, 4 en Business, 5 en Premium.",
  },
  {
    icon: BadgePercent,
    title: "Promotions",
    text: "Badges Promo et prix promotionnels sur les produits, avec les forfaits Business et Premium.",
  },
  {
    icon: Tags,
    title: "Catégories",
    text: "Un catalogue organisé par catégories avec les forfaits Business et Premium.",
  },
  {
    icon: Sparkles,
    title: "Stories et nouveautés",
    text: "Mets en avant un produit, une promo ou une actualité dans des stories temporaires.",
  },
  {
    icon: ShoppingCart,
    title: "Panier",
    text: "Ton client ajoute plusieurs produits, choisit les quantités et voit le total se calculer.",
  },
  {
    icon: WhatsAppIcon,
    title: "Commandes WhatsApp",
    text: "Le panier génère un message prérempli avec les produits, les quantités et le total.",
  },
  {
    icon: QrCode,
    title: "QR Code et lien de partage",
    text: "Chaque boutique publiée a son lien et son QR code, à partager ou à imprimer.",
  },
  {
    icon: BarChart3,
    title: "Statistiques",
    text: "Avec le forfait Premium : visites, scans du QR code et clics sur les boutons de ta boutique.",
  },
  {
    icon: MapPin,
    title: "Contact et localisation",
    text: "WhatsApp, téléphone, email, adresse et réseaux sociaux accessibles en un geste.",
  },
  {
    icon: Palette,
    title: "Palette visuelle intelligente",
    text: "Ajoute ton logo et ta couverture : Saly Boutik te propose des palettes harmonieuses.",
  },
  {
    icon: Smartphone,
    title: "Pensé pour le mobile",
    text: "Tout se gère depuis le téléphone, et la boutique peut être installée sur l'écran d'accueil.",
  },
];

export default function Features() {
  return (
    <section className="bg-[#FAFBFC] py-20" id="fonctionnalites">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="max-w-2xl">
          <span className="inline-flex items-center rounded-full bg-white px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#E5242A] shadow-sm">
            Fonctionnalités
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.1] text-[#111]">
            <AnimatedHeading lines={["Tout ce que ta boutique sait faire."]} />
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#555]">
            Des fonctions simples, réellement disponibles dans ton espace commerçant. Les limites dépendent de ton
            forfait, sans surprise.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 50}>
              <div className="h-full rounded-2xl border border-[#F0F1F3] bg-white p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDECEC] text-[#E5242A]">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-3 font-display text-[15px] font-extrabold text-[#111]">{title}</p>
                <p className="mt-1 text-[13px] leading-snug text-[#555]">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

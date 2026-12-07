import { BadgePercent, Package, Phone, QrCode, Share2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import Reveal from "@/components/landing/Reveal";
import AnimatedHeading from "@/components/landing/AnimatedHeading";

const CARDS = [
  {
    icon: Package,
    title: "Tes produits",
    text: "Photos, noms, prix, descriptions et informations utiles sur chaque article.",
  },
  {
    icon: Phone,
    title: "Tes contacts",
    text: "Téléphone, adresse, horaires : tes clients te joignent en un geste.",
  },
  {
    icon: WhatsAppIcon,
    title: "Ton WhatsApp",
    text: "Un bouton direct pour commander ou demander un renseignement.",
  },
  {
    icon: Share2,
    title: "Tes réseaux sociaux",
    text: "TikTok, Instagram, Facebook, Snapchat, YouTube : tout au même endroit.",
  },
  {
    icon: BadgePercent,
    title: "Tes promotions",
    text: "Nouveautés et offres spéciales, selon les fonctionnalités de ton forfait.",
  },
  {
    icon: QrCode,
    title: "Ton QR code",
    text: "À coller sur ton comptoir, ton emballage ou ta carte de visite.",
  },
];

export default function Solution() {
  return (
    <section className="bg-[#FAFBFC] py-20" id="solution">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="max-w-2xl">
          <span className="inline-flex items-center rounded-full bg-white px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#E5242A] shadow-sm">
            La solution
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.1] text-[#111]">
            <AnimatedHeading lines={["Tout ton commerce", "au même endroit."]} shimmerLast />
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#555]">
            Une seule page, accessible par un lien et un QR code, qui présente ton activité et permet à tes clients de
            te contacter directement.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 70}>
              <div className="h-full rounded-2xl border border-[#F0F1F3] bg-white p-5 transition-shadow hover:shadow-[0_18px_40px_-30px_rgba(17,17,17,0.5)]">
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

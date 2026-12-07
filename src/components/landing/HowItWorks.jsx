import { Link } from "@tanstack/react-router";
import { ArrowRight, Package, PenLine, Rocket, UserPlus } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import AnimatedHeading from "@/components/landing/AnimatedHeading";

const STEPS = [
  {
    icon: UserPlus,
    title: "Crée ton compte",
    text: "Inscris-toi depuis ton téléphone, avec ton email ou ton compte Google.",
  },
  {
    icon: PenLine,
    title: "Configure ta boutique",
    text: "Nom, activité, logo, couverture et couleurs : ta page prend forme.",
  },
  {
    icon: Package,
    title: "Ajoute tes produits",
    text: "Photos, prix et descriptions, dans les limites de ton forfait.",
  },
  {
    icon: Rocket,
    title: "Publie et partage",
    text: "Choisis ton forfait, publie, puis partage ton lien et ton QR code.",
  },
];

export default function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20" id="etapes">
      <Reveal className="max-w-2xl">
        <span className="inline-flex items-center rounded-full bg-[#FDECEC] px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#E5242A]">
          4 étapes
        </span>
        <h2 className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.1] text-[#111]">
          <AnimatedHeading lines={["Comment ça marche ?"]} />
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-[#555]">
          Pas besoin de savoir créer un site. Tu avances étape par étape, tout se fait depuis ton téléphone.
        </p>
      </Reveal>

      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <Reveal key={title} delay={i * 80}>
            <div className="relative h-full rounded-2xl border border-[#F0F1F3] bg-white p-5">
              <span className="absolute right-4 top-4 font-display text-[28px] font-extrabold leading-none text-[#F4F5F7]">
                {i + 1}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111] text-white">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-3 font-display text-[14.5px] font-extrabold text-[#111]">{title}</p>
              <p className="mt-1 text-[12.5px] leading-snug text-[#555]">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={120} className="mt-8">
        <Link
          to="/creer"
          className="btn-sheen inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#E5242A] px-6 text-[15px] font-bold text-white transition-transform hover:-translate-y-0.5"
        >
          Créer ma boutique <ArrowRight className="h-4 w-4" />
        </Link>
      </Reveal>
    </section>
  );
}

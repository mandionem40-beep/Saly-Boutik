import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/landing/Reveal";

export default function CtaBand() {
  return (
    <section className="px-5 pb-20">
      <Reveal>
        <div className="hero-gradient relative mx-auto max-w-6xl overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-10 sm:py-16">
          <div className="hero-grid absolute inset-0" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl font-display text-[clamp(1.7rem,3.6vw,2.7rem)] font-extrabold leading-[1.1] text-white">
              Prêt à donner une vitrine à tes produits ?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[14.5px] leading-relaxed text-white/80">
              Crée ta boutique, ajoute tes produits et partage-la avec tes clients. Tout simplement.
            </p>
            <Link
              to="/creer"
              className="btn-sheen mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-white px-6 text-[15px] font-bold text-[#E5242A] shadow-lg transition-transform hover:-translate-y-0.5"
            >
              Créer ma boutique maintenant <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-3 text-[11.5px] text-white/60">Gratuit pour commencer. Tu publies quand tu es prêt.</p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

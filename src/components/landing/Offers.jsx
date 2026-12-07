import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { trackPlatform } from "@/lib/platform-events";
import { formatFcfa } from "@/lib/format";
import { landingPlans } from "@/lib/landing-plans";
import Reveal from "@/components/landing/Reveal";
import AnimatedHeading from "@/components/landing/AnimatedHeading";

const yes = "Oui";

const COMPARISON = [
  { label: "Produits", value: (p) => `${p.limits.products}` },
  { label: "Photos par produit", value: (p) => `${p.limits.gallery}` },
  { label: "Catégories", value: (p) => (p.limits.categories ? yes : "Non") },
  { label: "Badges Promo", value: (p) => (p.limits.badges ? yes : "Non") },
  { label: "Intégration (1er mois inclus)", value: (p) => (p.price > 0 ? formatFcfa(p.price) : "Gratuit") },
  { label: "Ensuite, chaque mois", value: (p) => (p.price > 0 ? formatFcfa(p.monthly) : "—") },
  { label: "Panier", value: () => yes },
  { label: "Commande WhatsApp", value: () => yes },
  { label: "Statistiques", value: (p) => (p.limits.stats ? yes : "Non") },
  { label: "Contact WhatsApp, appel, localisation", value: () => yes },
];

function PlanCard({ plan }) {
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl border bg-white p-5",
        plan.featured
          ? "border-[#E5242A] shadow-[0_30px_60px_-30px_rgba(229,36,42,0.45)] lg:-translate-y-2"
          : "border-[#E5E7EB] shadow-sm"
      )}
    >
      {plan.featured && (
        <span className="absolute -top-3 left-5 rounded-full bg-[#E5242A] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
          Recommandé
        </span>
      )}
      <p className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">{plan.name}</p>
      <p className="mt-2 font-display text-[1.85rem] font-extrabold leading-none text-[#111]">
        {plan.price > 0 ? formatFcfa(plan.price) : "0 FCFA"}
      </p>
      <p className="mt-1.5 text-[12px] font-semibold text-muted-foreground">
        {plan.price > 0 ? `à l'inscription, puis ${formatFcfa(plan.monthly)} / mois` : "30 jours offerts"}
      </p>

      <ul className="mt-4 flex-1 space-y-2">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-[12.5px] leading-snug text-[#111]">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5242A]" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Link
        to="/creer"
        search={{ offre: plan.slug || undefined }}
        onClick={() => trackPlatform("plan_selected", { source: "landing", meta: plan.name })}
        className={cn(
          "mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-bold transition-colors",
          plan.featured
            ? "bg-[#E5242A] text-white hover:bg-[#C81D23]"
            : "border border-[#111] text-[#111] hover:bg-[#111] hover:text-white"
        )}
      >
        {plan.cta}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export default function Offers({ offers = [] }) {
  const plans = landingPlans(offers);

  useEffect(() => {
    trackPlatform("plan_viewed", { source: "landing", path: "/#offres" });
  }, []);

  return (
    <section id="offres" className="bg-[#F8F9FA] py-20">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex rounded-full bg-[#FDECEC] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#E5242A]">
            Nos offres
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-extrabold leading-tight text-[#111]">
            <AnimatedHeading lines={["Choisis ton forfait."]} />
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Saly Boutik fonctionne par abonnement : commence gratuitement, puis active le forfait adapté à ton
            catalogue avec de petits frais d'intégration et une mensualité. Les limites affichées sont celles réellement appliquées à ta boutique.
          </p>
        </Reveal>

        <Reveal delay={120} className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan, i) => (
            <div key={plan.key} style={{ "--i": i }} className="stagger-item">
              <PlanCard plan={plan} />
            </div>
          ))}
        </Reveal>

        <Reveal delay={160} className="mt-10 hidden overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white lg:block">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#F1F2F4] text-left">
                <th className="px-4 py-3 font-display text-[12px] font-bold uppercase tracking-wider text-muted-foreground">
                  Comparatif
                </th>
                {plans.map((plan) => (
                  <th key={plan.key} className="px-3 py-3 text-center font-display text-[12.5px] font-extrabold text-[#111]">
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row) => (
                <tr key={row.label} className="border-b border-[#F7F8FA] last:border-0">
                  <td className="px-4 py-2.5 text-[#333]">{row.label}</td>
                  {plans.map((plan) => {
                    const value = row.value(plan);
                    return (
                      <td key={plan.key} className="px-3 py-2.5 text-center font-semibold text-[#111]">
                        {value === "Non" ? <Minus className="mx-auto h-4 w-4 text-[#C9CDD3]" /> : value}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>

        <p className="mx-auto mt-6 max-w-2xl text-center text-[12px] leading-relaxed text-muted-foreground">
          Le forfait gratuit publie ta boutique immédiatement, sans paiement : 4 produits, 5 photos par produit et 30
          jours offerts. Les forfaits payants augmentent tes limites, tes produits et tes photos restent conservés.
        </p>
      </div>
    </section>
  );
}

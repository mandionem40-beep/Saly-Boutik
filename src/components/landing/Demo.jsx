import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, MapPin, Smartphone, Star, UtensilsCrossed } from "lucide-react";
import DemoPhone from "@/components/site/DemoPhone";
import AnimatedHeading from "@/components/landing/AnimatedHeading";
import { cn } from "@/lib/utils";

// Captures de maquette fournies par le client : affichées telles quelles dans
// l'écran du téléphone.
const SCREENSHOTS = {
  tech: "https://base44.app/api/apps/6b01b765c3a1aa836ab0f75a/files/mp/public/6b01b765c3a1aa836ab0f75a/ed5e07d8270c19140461e6470a7c4419_tech-store-dakar-phone.png",
  resto:
    "https://base44.app/api/apps/6b01b765c3a1aa836ab0f75a/files/mp/public/6b01b765c3a1aa836ab0f75a/822f01aad794ca1e37ba5eb478ecbc2f_saveurs-du-terroir-phone.png",
};

const EXAMPLES = [
  {
    key: "tech",
    icon: Smartphone,
    badge: "Électronique",
    title: "TECH STORE DAKAR",
    desc: "Smartphones, accessoires, gadgets et high-tech.",
    highlights: [
      "Bannière high-tech et identité vérifiée",
      "Catégories, promotions et produits en FCFA",
      "Commande WhatsApp avec message prérempli",
      "Avis clients notés et validés par le commerçant",
    ],
  },
  {
    key: "resto",
    icon: UtensilsCrossed,
    badge: "Restauration & alimentation",
    title: "SAVEURS DU TERROIR",
    desc: "Plats, jus, menus, grillades et produits alimentaires.",
    highlights: [
      "Menus, plats locaux et jus naturels",
      "Catégories alimentaires et promotions du jour",
      "Commande WhatsApp par plat ou par menu",
      "Avis clients notés et validés par le commerçant",
    ],
  },
];

export default function Demo({ demos }) {
  const [active, setActive] = useState("tech");
  const current = EXAMPLES.find((e) => e.key === active) || EXAMPLES[0];
  const data = demos?.[active] || null;
  const slug = data?.business?.slug;

  return (
    <section id="demo" className="bg-[#111111] py-20">
      <div className="mx-auto max-w-6xl px-5">
        <div className="max-w-2xl text-white">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
            Démonstration
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-extrabold leading-tight">
            <AnimatedHeading lines={["Une page adaptée à chaque activité"]} />
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/70">
            Restaurant, boutique alimentaire, commerce ou grossiste : Saly Boutik vous permet de présenter votre activité
            dans une page professionnelle accessible en un scan.
          </p>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="grid gap-3 sm:grid-cols-2">
              {EXAMPLES.map(({ key, icon: Icon, badge, desc }) => {
                const isActive = key === active;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActive(key)}
                    aria-pressed={isActive}
                    className={cn(
                      "group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300",
                      isActive
                        ? "border-[#E5242A] bg-[#E5242A]/12 shadow-[0_18px_40px_-24px_rgba(229,36,42,0.9)]"
                        : "border-white/12 bg-white/[0.04] hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.07]"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
                          isActive ? "bg-[#E5242A] text-white" : "bg-white/10 text-white/80"
                        )}
                      >
                        <Icon style={{ width: 18, height: 18 }} />
                      </span>
                      <span className="text-[12.5px] font-extrabold uppercase tracking-wide text-white">
                        {badge}
                      </span>
                    </span>
                    <span className="mt-2 block text-xs leading-snug text-white/65">{desc}</span>
                    {isActive && (
                      <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-[#E5242A] ring-4 ring-[#E5242A]/20" />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="mt-6 font-display text-sm font-extrabold uppercase tracking-wide text-white/50">
              {current.title}
            </p>
            <ul className="mt-3 space-y-2.5 text-sm text-white/75">
              {current.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
                  {item}
                </li>
              ))}
            </ul>

            {slug && (
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Link
                  to="/b/$slug"
                  params={{ slug }}
                  search={{ demo: "1" }}
                  className="cta-glow group inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-5 text-sm font-bold text-[#111] transition-transform hover:-translate-y-0.5"
                >
                  Ouvrir la page complète
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/b/$slug"
                  params={{ slug }}
                  search={{ demo: "1" }}
                  hash="avis"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 text-sm font-bold text-white transition-colors hover:border-white/40 hover:bg-white/10"
                >
                  <Star className="h-4 w-4 text-[#E5242A]" />
                  Voir les avis clients
                </Link>
                <Link
                  to="/b/$slug"
                  params={{ slug }}
                  search={{ demo: "1" }}
                  hash="localisation"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 text-sm font-bold text-white transition-colors hover:border-white/40 hover:bg-white/10"
                >
                  <MapPin className="h-4 w-4 text-[#E5242A]" />
                  Voir la carte
                </Link>
              </div>
            )}

            <p className="mt-5 inline-flex rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs leading-snug text-white/55">
              Démonstrations illustratives : commerces, produits et prix fictifs, à titre d'exemple.
            </p>
          </div>

          <div className="mx-auto w-full max-w-[360px]">
            {data ? (
              <div key={active} className="demo-swap">
                <div className="lg:[transform:perspective(1500px)_rotateY(-6deg)]">
                  <div className="demo-float">
                    <DemoPhone data={data} image={SCREENSHOTS[active]} plain className="mx-auto" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/15 bg-white/5 p-6 text-center text-sm text-white/60">
                Aperçu indisponible pour le moment.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

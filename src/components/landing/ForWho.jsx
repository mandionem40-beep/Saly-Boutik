import Reveal from "@/components/landing/Reveal";
import Marquee from "@/components/landing/Marquee";
import AnimatedHeading from "@/components/landing/AnimatedHeading";

const PROFILES = [
  "Boutiques de vêtements",
  "Vendeurs de chaussures",
  "Cosmétiques et soins",
  "Électronique et accessoires",
  "Restaurants",
  "Alimentation et produits frais",
  "Artisans",
  "Prestataires de services",
  "Commerçants indépendants",
];

export default function ForWho() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20" id="pour-qui">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <Reveal variant="left">
          <span className="inline-flex items-center rounded-full bg-[#FDECEC] px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#E5242A]">
            Pour qui ?
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.1] text-[#111]">
            <AnimatedHeading lines={["Si tu vends,", "Saly Boutik est pour toi."]} />
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#555]">
            Une seule page suffit pour présenter ton activité, tes produits et tes contacts, que tu vendes en boutique,
            à domicile ou en ligne.
          </p>
        </Reveal>

        <div className="min-w-0 space-y-3">
          {[PROFILES.slice(0, 5), PROFILES.slice(5)].map((row, index) => (
            <Marquee key={row[0]} reverse={index === 1}>
              {row.map((profile) => (
                <span key={profile} className="btn-glass inline-flex whitespace-nowrap rounded-full border border-[#E5E7EB] px-5 py-3 text-[13.5px] font-semibold text-[#111]">
                  {profile}
                </span>
              ))}
            </Marquee>
          ))}
        </div>
      </div>
    </section>
  );
}

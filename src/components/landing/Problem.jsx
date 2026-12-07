import { AlertCircle } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import AnimatedHeading from "@/components/landing/AnimatedHeading";

const PROBLEMS = [
  "Envoyer les photos de tes produits une par une, à chaque client.",
  "Répéter les mêmes prix et les mêmes informations toute la journée.",
  "Ne pas avoir de catalogue organisé à montrer.",
  "Perdre du temps à répondre aux mêmes questions.",
  "Ne pas avoir un lien unique pour présenter toute ton activité.",
];

export default function Problem() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20" id="probleme">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <Reveal variant="left">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FDECEC] px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#E5242A]">
            <AlertCircle className="h-3.5 w-3.5" /> Le quotidien du commerçant
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.1] text-[#111]">
            <AnimatedHeading lines={["Vendre sur WhatsApp,", "c'est bien.", "Tout répéter, c'est fatigant."]} />
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#555]">
            Tes clients veulent juste voir tes produits, connaître les prix et te joindre. Aujourd'hui, ça passe par
            dix messages différents.
          </p>
        </Reveal>

        <div className="grid gap-2.5">
          {PROBLEMS.map((text, i) => (
            <Reveal key={text} delay={i * 60}>
              <div className="flex items-start gap-3 rounded-xl border border-[#F0F1F3] bg-white px-4 py-3">
                <span className="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-[#E5242A]" />
                <p className="text-[13.5px] leading-snug text-[#333]">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

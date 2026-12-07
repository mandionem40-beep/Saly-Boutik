import { BarChart3, ImagePlus, PencilLine, Smartphone } from "lucide-react";
import InstallApp from "@/components/site/InstallApp";
import QrCode from "@/components/QrCode";
import { BRAND } from "@/lib/brand";
import Reveal from "@/components/landing/Reveal";
import AnimatedHeading from "@/components/landing/AnimatedHeading";

const POINTS = [
  { icon: Smartphone, title: "Création depuis le téléphone", text: "Aucun ordinateur nécessaire." },
  { icon: ImagePlus, title: "Ajout de produits", text: "Photos et prix en quelques gestes." },
  { icon: PencilLine, title: "Modifications à tout moment", text: "Prix, infos, contacts : tu changes quand tu veux." },
  { icon: BarChart3, title: "Statistiques", text: "Visites, scans et clics avec le forfait Premium." },
];

export default function MobileSection() {
  const siteHost = String(BRAND.siteUrl || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <section className="bg-[#111] py-20 text-white" id="mobile">
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <Reveal>
            <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-white/80">
              Pensé pour le mobile
            </span>
            <h2 className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.1] text-white">
              <AnimatedHeading lines={["Ta boutique", "dans ta poche."]} />
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70">
              Saly Boutik fonctionne sur tous les téléphones, même avec une connexion faible. Tu peux aussi
              l'installer comme application sur ton écran d'accueil : elle s'ouvre alors comme une application normale,
              sans passer par le navigateur.
            </p>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {POINTS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl bg-white/5 p-3.5">
                  <Icon className="h-4 w-4 text-[#ff6b6f]" />
                  <p className="mt-2 text-[12.5px] font-bold text-white">{title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-white/55">{text}</p>
                </div>
              ))}
            </div>

            <div className="mt-7">
              <InstallApp variant="solid" />
              <p className="mt-2 text-[11px] text-white/45">
                Installation directe sur Android et ordinateur. Sur iPhone et iPad, un guide en 3 étapes s'affiche.
              </p>
            </div>
          </Reveal>

          <Reveal variant="right" delay={120}>
            <div className="mx-auto w-full max-w-[300px] rounded-2xl border border-white/15 bg-white/5 p-4">
              <div className="rounded-xl bg-white p-4">
                <QrCode value={BRAND.siteUrl} className="mx-auto w-full max-w-[176px]" />
              </div>
              <p className="mt-3 text-center font-display text-[13.5px] font-extrabold text-white">
                Ouvre Saly Boutik sur ton téléphone
              </p>
              <p className="mt-1 text-center text-[11.5px] leading-snug text-white/60">
                Scanne ce QR code avec l'appareil photo : la boutique s'ouvre directement, prête à être installée sur ton
                écran d'accueil.
              </p>
              <a
                href={BRAND.siteUrl}
                className="mt-3 flex min-h-10 items-center justify-center rounded-lg bg-white/10 text-[12px] font-semibold text-white transition-colors hover:bg-white/15"
              >
                {siteHost}
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

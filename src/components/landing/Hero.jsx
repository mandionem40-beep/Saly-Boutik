import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { ArrowRight, Clock, MessageCircle, QrCode, Smartphone } from "lucide-react";
import AnimatedHeading from "@/components/landing/AnimatedHeading";
import HeroPhone from "@/components/landing/HeroPhone";
import FloatingIcon from "@/components/landing/FloatingIcon";

const FEATURES = [
  { icon: Smartphone, title: "Depuis ton téléphone", text: "Tout se crée et se gère sur mobile." },
  { icon: Clock, title: "Prêt en quelques minutes", text: "Nom, produits, prix, contacts." },
  { icon: QrCode, title: "Un lien et un QR code", text: "À partager partout, à imprimer." },
  { icon: MessageCircle, title: "Tes clients te contactent", text: "WhatsApp, appel, réseaux sociaux." },
];

// `mpos` : position sur mobile (le téléphone est centré et plus étroit),
// `pos` : position sur tablette et ordinateur.
const FLOATING = [
  { name: "whatsapp", mpos: { left: "0%", top: "14%" }, pos: { left: "-4%", top: "18%" }, size: "h-10 w-10 lg:h-12 lg:w-12", delay: "0s", duration: "7s", tilt: true },
  { name: "instagram", mpos: { left: "102%", top: "4%" }, pos: { left: "102%", top: "6%" }, size: "h-10 w-10 lg:h-12 lg:w-12", delay: "1.1s", duration: "8s" },
  { name: "facebook", mpos: { left: "-2%", top: "46%" }, pos: { left: "-10%", top: "50%" }, size: "h-9 w-9 lg:h-11 lg:w-11", delay: "0.6s", duration: "6.5s", tilt: true },
  { name: "tiktok", mpos: { left: "104%", top: "38%" }, pos: { left: "108%", top: "42%" }, size: "h-10 w-10 lg:h-12 lg:w-12", delay: "1.8s", duration: "7.5s" },
  { name: "youtube", mpos: { left: "6%", top: "78%" }, pos: { left: "2%", top: "82%" }, size: "h-9 w-9 lg:h-11 lg:w-11", delay: "1.4s", duration: "8.5s", tilt: true },
  { name: "phone", mpos: { left: "74%", top: "-5%" }, pos: { left: "68%", top: "-6%" }, size: "h-9 w-9 lg:h-11 lg:w-11", delay: "0.3s", duration: "6s" },
  { name: "snapchat", mpos: { left: "103%", top: "58%" }, pos: { left: "104%", top: "60%" }, size: "h-10 w-10 lg:h-12 lg:w-12", delay: "0.9s", duration: "7.2s" },
  { name: "maps", mpos: { left: "104%", top: "74%" }, pos: { left: "104%", top: "78%" }, size: "h-9 w-9 lg:h-10 lg:w-10", delay: "2.1s", duration: "7s", tilt: true },
  { name: "mail", mpos: { left: "18%", top: "97%" }, pos: { left: "18%", top: "100%" }, size: "h-9 w-9 lg:h-10 lg:w-10", delay: "2.6s", duration: "9s" },
];

export default function Hero({ demo }) {
  return (
    <section className="relative -mt-[76px] overflow-hidden pb-10 pt-[76px] sm:pt-[84px]">
      <div className="hero-gradient absolute inset-0" />
      <div className="hero-grid absolute inset-0" />
      <div className="orb-drift pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-[#E5242A]/40 blur-[90px]" />
      <div className="orb-drift-slow pointer-events-none absolute -right-20 bottom-6 h-80 w-80 rounded-full bg-[#ff4d52]/25 blur-[110px]" />

      <div className="relative mx-auto max-w-6xl px-5 pb-8 pt-10 sm:pt-14">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="text-white">
            <span className="anim-fade inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
              </span>
              Boutique en ligne pour les commerçants
            </span>

            <h1 className="mt-5 font-display text-[clamp(1.9rem,4.2vw,3.15rem)] font-extrabold leading-[1.08] text-white">
              <AnimatedHeading
                lines={["Ta boutique en une page.", "Tes produits à portée de clic."]}
                delay={180}
                step={95}
                shimmerLast
              />
            </h1>

            <p
              className="anim-up mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-white/85"
              style={{ animationDelay: "520ms" }}
            >
              Crée ta boutique digitale, ajoute tes produits, partage ton lien ou ton QR code et reçois les commandes de
              tes clients sur WhatsApp.
            </p>

            <div className="anim-up mt-8 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: "660ms" }}>
              <Link
                to="/creer"
                className="btn-sheen inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-white px-6 text-[15px] font-bold text-[#E5242A] shadow-lg transition-transform hover:-translate-y-0.5"
              >
                Créer ma boutique
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#demo"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-white/40 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                Voir la démo
              </a>
            </div>

            <p
              className="anim-up mt-3 flex flex-wrap items-center gap-1.5 text-[13px] text-white/80"
              style={{ animationDelay: "820ms" }}
            >
              <span>Déjà une boutique ?</span>
              <Link
                to="/login"
                className="font-semibold text-white underline decoration-white/40 underline-offset-4 transition-colors hover:decoration-white"
              >
                Se connecter
              </Link>
            </p>

            <dl className="mt-9 grid max-w-md grid-cols-3 gap-4 border-t border-white/15 pt-6">
              {[
                ["1 page", "pour toute ton activité"],
                ["1 lien", "à partager partout"],
                ["1 QR", "à scanner en boutique"],
              ].map(([value, label], i) => (
                <div key={label} className="anim-up" style={{ animationDelay: `${820 + i * 110}ms` }}>
                  <dt className="font-display text-xl font-extrabold text-white">{value}</dt>
                  <dd className="mt-0.5 text-xs leading-snug text-white/65">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <HeroPhone demo={demo}>
            {FLOATING.map(({ name, mpos, pos, size, delay, duration, tilt }) => {
              const animation = `${tilt ? "floatTilt" : "floatY"} ${duration} ease-in-out ${delay} infinite`;

              return (
                <Fragment key={name}>
                  <FloatingIcon
                    name={name}
                    animation={animation}
                    sizeClass="h-8 w-8"
                    position={mpos}
                    visibility="sm:hidden"
                  />
                  <FloatingIcon
                    name={name}
                    animation={animation}
                    sizeClass={size}
                    position={pos}
                    visibility="hidden sm:block"
                  />
                </Fragment>
              );
            })}
          </HeroPhone>
        </div>
      </div>

      <div className="relative mx-auto max-w-6xl px-5 pb-6">
        <div className="grid gap-4 rounded-2xl bg-white p-4 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.55)] sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <div
              key={title}
              className="anim-up flex items-start gap-3 px-1 py-2"
              style={{ animationDelay: `${1000 + i * 100}ms` }}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDECEC] text-[#E5242A]">
                <Icon style={{ width: 18, height: 18 }} />
              </span>
              <div>
                <p className="text-sm font-bold text-[#111]">{title}</p>
                <p className="text-xs text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`@keyframes floatY{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
      @keyframes floatTilt{0%,100%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-14px) rotate(5deg)}}
      @media (prefers-reduced-motion: reduce){.hero-float{animation:none !important}}`}</style>
    </section>
  );
}

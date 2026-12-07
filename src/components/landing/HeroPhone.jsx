import { useMemo, useState } from "react";
import PhoneMockup from "@/components/site/PhoneMockup";
import DemoPhone from "@/components/site/DemoPhone";

// Maquette « Tech Store Dakar » affichée dans le Hero (téléphone sur fond transparent).
const HERO_SCREEN =
  "https://base44.app/api/apps/6b01b765c3a1aa836ab0f75a/files/mp/public/6b01b765c3a1aa836ab0f75a/ed5e07d8270c19140461e6470a7c4419_tech-store-dakar-phone.png";

const MAX_TILT = 15; // degrés d'inclinaison
const MAX_SHIFT = 14; // déplacement en pixels

/**
 * Téléphone du Hero : il s'incline et se déplace dans la direction du curseur
 * dès que la souris approche, puis revient doucement au centre quand elle part.
 */
export default function HeroPhone({ demo, children }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const phone = useMemo(
    () =>
      demo ? (
        <DemoPhone image={HERO_SCREEN} plain className="w-[280px] sm:w-[320px] lg:w-[350px]" />
      ) : (
        <PhoneMockup className="w-[292px] sm:w-[316px] lg:w-[330px]" />
      ),
    [demo]
  );

  const handleMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPos({
      x: (event.clientX - rect.left) / rect.width - 0.5,
      y: (event.clientY - rect.top) / rect.height - 0.5,
    });
  };

  const transform = `rotateY(${(pos.x * MAX_TILT).toFixed(2)}deg) rotateX(${(-pos.y * MAX_TILT * 0.7).toFixed(
    2
  )}deg) translate3d(${(pos.x * MAX_SHIFT).toFixed(1)}px, ${(pos.y * MAX_SHIFT).toFixed(1)}px, 0)`;

  return (
    <div
      className="relative mx-auto flex justify-center lg:justify-end"
      onMouseMove={handleMove}
      onMouseLeave={() => setPos({ x: 0, y: 0 })}
    >
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-[-18%] top-[58%] h-36 rounded-full bg-[#ff4d52]/55 blur-[70px]" />

        {children}

        <div className="hero-phone-in relative z-10 w-fit">
          <div className="hero-phone-shadow pointer-events-none absolute inset-x-[-8%] bottom-[-4%] h-9 rounded-full bg-black/55 blur-2xl" />
          <div className="hero-phone-float" style={{ perspective: "1400px" }}>
            <div
              className="transition-transform duration-200 ease-out will-change-transform"
              style={{ transform }}
            >
              {phone}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

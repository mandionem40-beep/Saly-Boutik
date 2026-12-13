import { useEffect, useRef } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

// Symbole officiel Saly Boutik (issu du logo fourni), détouré sur fond blanc.
export function BrandMark({ className }) {
  return (
    <img
      src={BRAND.icon}
      alt=""
      aria-hidden="true"
      width={40}
      height={40}
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

export function Wordmark({ className, light = false, markClassName }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 select-none", className)}>
      <BrandMark className={cn("h-8 w-8", markClassName)} />
      <span
        className={cn(
          "font-display text-[1.15rem] font-extrabold leading-none tracking-tight",
          light ? "text-white" : "text-[#111111]"
        )}
      >
        Saly
      </span>
      <span className="inline-flex items-center gap-1 rounded-md bg-[#E5242A] px-1.5 py-1 font-display text-[0.95rem] font-extrabold leading-none text-white">
        <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
        Boutik
      </span>
    </span>
  );
}

// Un clic sur le logo ramène à l'accueil ; quatre clics rapprochés ouvrent la connexion.
export default function Logo({ className, light = false, withSlogan = false, to = "/", secret = false, image = false }) {
  const navigate = useNavigate();
  const clicks = useRef(0);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleSecretClick = () => {
    clicks.current += 1;
    clearTimeout(timer.current);
    if (clicks.current >= 4) {
      clicks.current = 0;
      navigate({ to: "/login" });
      return;
    }
    timer.current = setTimeout(() => {
      const singleClick = clicks.current === 1;
      clicks.current = 0;
      if (singleClick) navigate({ to: "/" });
    }, 700);
  };

  // Logo officiel complet (sac + « Saly » + « Boutik ») pour le bandeau du site.
  const mark = image ? (
    <img
      src="/brand/saly-boutik-logo-bandeau.png?v=1"
      alt={BRAND.name}
      width={720}
      height={142}
      className="h-7 w-auto select-none sm:h-9"
      draggable={false}
    />
  ) : (
    <Wordmark light={light} />
  );

  const content = (
    <span className={cn("inline-flex flex-col gap-1", className)}>
      {secret ? (
        <button type="button" onClick={handleSecretClick} aria-label={BRAND.name} className="inline-flex text-left">
          {mark}
        </button>
      ) : (
        mark
      )}
      {withSlogan && (
        <span className={cn("text-[11px] font-medium", light ? "text-white/70" : "text-muted-foreground")}>
          {BRAND.slogan}
        </span>
      )}
    </span>
  );

  if (secret || !to) return content;

  return (
    <Link to={to} className="inline-flex" aria-label={`${BRAND.name} — Accueil`}>
      {content}
    </Link>
  );
}

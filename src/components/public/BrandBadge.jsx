import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/**
 * Badge « Créé avec Saly Boutik » : présent sur les pages publiques et sur les
 * pages produit, il ramène le visiteur vers la page d'accueil.
 */
export default function BrandBadge({ className, style, label = "Créé avec" }) {
  return (
    <Link
      to="/"
      aria-label="Découvrir Saly Boutik"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10.5px] font-semibold transition-colors hover:border-[#E5242A] hover:text-[#E5242A]",
        className
      )}
      style={style}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#E5242A]" />
      <span>
        {label} <span className="font-extrabold text-[#E5242A]">Saly Boutik</span>
      </span>
    </Link>
  );
}

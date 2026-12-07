import { Link } from "@tanstack/react-router";
import { ArrowLeft, Eye } from "lucide-react";

/**
 * Barre de mode aperçu : visible uniquement pour le propriétaire connecté
 * de la boutique (vérifié côté serveur), jamais pour un visiteur.
 */
export default function PreviewBar({ business }) {
  if (!business?.is_owner) return null;
  return (
    <div
      className="sticky top-0 z-[70] flex items-center gap-2 border-b border-white/10 bg-[#111] px-3 py-1.5 text-white"
      style={{ paddingTop: "max(0.375rem, env(safe-area-inset-top))" }}
    >
      <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide">
        <Eye className="h-3.5 w-3.5 text-[#FF8A8A]" /> Mode aperçu
      </span>
      <span className="hidden truncate text-[10.5px] text-white/55 sm:inline">
        Vous voyez votre boutique comme vos clients
      </span>
      <Link
        to="/espace"
        className="ml-auto inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full bg-[#E5242A] px-3 text-[11.5px] font-bold text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Retour à mon espace
      </Link>
    </div>
  );
}

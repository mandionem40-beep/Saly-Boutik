import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

/**
 * Barre affichée uniquement quand la page commerçant est ouverte depuis la
 * section Démonstration de la landing : permet d'y revenir en un clic.
 */
export default function DemoBackBar() {
  return (
    <div className="bg-[#111111] text-white">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <Link
          to="/"
          hash="demo"
          className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-white/10 px-3 text-[13px] font-bold transition-colors hover:bg-white/20"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la démonstration
        </Link>
        <span className="hidden text-[10px] font-bold uppercase tracking-wide text-white/50 sm:block">
          Exemple de page
        </span>
      </div>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { BarChart3, Lock } from "lucide-react";

/** Encart affiché quand le forfait n'inclut pas les statistiques. */
export default function StatsLock({ compact = false, linkable = true }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-5 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF1F1] text-[#E5242A]">
        {compact ? <Lock className="h-5 w-5" /> : <BarChart3 className="h-5 w-5" />}
      </span>
      <p className="mt-3 font-display text-[14px] font-extrabold text-[#111]">Statistiques incluses dans le forfait Premium</p>
      <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
        Visites de ta page, scans du QR Code, clics WhatsApp et produits les plus consultés : passe au forfait Premium
        pour suivre l'activité de ta boutique.
      </p>
      {linkable && (
        <Link
          to="/espace/publier"
          className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl bg-[#E5242A] px-4 text-[12.5px] font-bold text-white"
        >
          Voir le forfait Premium
        </Link>
      )}
    </div>
  );
}

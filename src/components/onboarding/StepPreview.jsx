import { Link } from "@tanstack/react-router";
import { Eye, Sparkles } from "lucide-react";
import BusinessPageView from "@/components/public/BusinessPageView";

// Étape 8 : vrai aperçu de la vitrine et rappel du forfait gratuit.
// Aucun forfait n'est imposé : la publication reste un clic.
const FREE_LIMITS = ["4 produits", "5 photos par produit", "30 jours", "Lien + QR Code"];

export default function StepPreview({ data }) {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_10px_30px_-24px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-1.5 border-b border-[#F1F2F4] bg-[#FCFCFD] px-3 py-2">
          <Eye className="h-3.5 w-3.5 text-[#E5242A]" />
          <p className="text-[11.5px] font-bold text-[#111]">Aperçu de ta vitrine</p>
          <span className="ml-auto rounded-full bg-[#F1F2F4] px-2 py-0.5 text-[9.5px] font-bold uppercase text-muted-foreground">
            Aperçu
          </span>
        </div>
        <div className="max-h-[58vh] overflow-y-auto">
          <BusinessPageView data={data} preview />
        </div>
      </div>

      <div className="rounded-2xl border border-[#F5D9A8] bg-[#FFFBF3] p-4">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#B45309]" />
          <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#B45309]">Forfait gratuit</p>
        </div>
        <p className="mt-1 font-display text-[14px] font-extrabold text-[#111]">Tu publies avec le forfait gratuit</p>
        <p className="mt-0.5 text-[11.5px] leading-snug text-[#5B4636]">
          Ta page est en ligne tout de suite, sans paiement. Pour plus de produits, plus de photos et les catégories,
          tu pourras passer à un forfait quand tu veux.
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {FREE_LIMITS.map((limit) => (
            <span
              key={limit}
              className="rounded-full border border-[#F5D9A8] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#7C4A03]"
            >
              {limit}
            </span>
          ))}
        </div>
        <Link
          to="/espace/publier"
          className="mt-3 inline-flex min-h-9 items-center justify-center rounded-lg border border-[#E5C79A] bg-white px-3 text-[11.5px] font-bold text-[#7C4A03]"
        >
          Voir les forfaits
        </Link>
      </div>
    </div>
  );
}

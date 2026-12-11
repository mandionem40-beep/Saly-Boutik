import { Crown, Check, Infinity as InfinityIcon, Loader2, Rocket } from "lucide-react";

const PERKS = [
  "Toutes les fonctions du forfait Premium",
  "Aucun abonnement, aucune mensualité",
  "Jamais mise hors ligne pour un paiement",
  "Statistiques complètes, stories et promotions",
];

/** Carte « Accès offert » : boutique privilégiée, dispensée de toute facturation. */
export default function VipPlanCard({ planName, online, onPublish, busy = false, compact = false }) {
  return (
    <div className="vip-card relative overflow-hidden rounded-2xl p-[1.5px]">
      <div className="relative rounded-[15px] bg-[#0F0F12] p-4 text-white">
        <div className="vip-glow pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full" />
        <div className="relative flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F7D774] to-[#C99A2E] text-[#1A1408] shadow-[0_6px_20px_rgba(247,215,116,.35)]">
            <Crown className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-bold uppercase tracking-[.18em] text-[#F7D774]">Accès offert</p>
            <p className="font-display text-[16px] font-extrabold leading-tight">
              {planName || "Premium · Accès illimité"}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-white/70">
              <InfinityIcon className="h-3.5 w-3.5" /> Sans date de fin · offert par Saly Boutik
            </p>
          </div>
        </div>
        {!compact && (
          <ul className="relative mt-3 grid gap-1.5 sm:grid-cols-2">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-1.5 text-[11.5px] text-white/85">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F7D774]" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
        )}
        {onPublish && !online ? (
          <button
            type="button"
            onClick={onPublish}
            disabled={busy}
            className="relative mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F7D774] to-[#E2B33E] text-[12.5px] font-extrabold text-[#1A1408] disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            Mettre ma boutique en ligne
          </button>
        ) : null}
      </div>
    </div>
  );
}

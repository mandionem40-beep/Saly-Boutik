import VipPlanCard from "@/components/merchant/VipPlanCard";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, TimerReset } from "lucide-react";
import { formatDate, formatFcfa } from "@/lib/format";

const pad = (value) => String(value).padStart(2, "0");

const UNITS = [
  { key: "days", label: "Jours" },
  { key: "hours", label: "Heures" },
  { key: "minutes", label: "Min" },
  { key: "seconds", label: "Sec" },
];

/**
 * Décompte de la période en cours : les 30 jours offerts, ou la période payée
 * de l'abonnement (31 jours). Avertit avant l'échéance du renouvellement.
 */
export default function PlanCountdown({ validity, plan }) {
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (validity?.kind === "vip" || plan?.vip) return <VipPlanCard planName={plan?.name} compact />;
  if (!validity?.expires_at) return null;

  const end = new Date(validity.expires_at).getTime();
  if (Number.isNaN(end)) return null;

  const start = new Date(validity.start || validity.expires_at).getTime();
  const remaining = Math.max(0, end - (now ?? Date.now()));
  const expired = remaining <= 0;
  const total = Math.max(1, end - start);
  const progress = Math.min(100, Math.max(0, ((total - remaining) / total) * 100));

  const paid = validity.kind === "paid";
  const soon = !expired && remaining <= 5 * 86400000;
  const monthly = formatFcfa(validity.monthly_price || 0);

  const values = {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor((remaining % 86400000) / 3600000),
    minutes: Math.floor((remaining % 3600000) / 60000),
    seconds: Math.floor((remaining % 60000) / 1000),
  };

  return (
    <section
      className="relative overflow-hidden rounded-2xl text-white shadow-[0_20px_44px_-26px_rgba(178,18,26,0.95)]"
      style={{ background: "linear-gradient(135deg, #E5242A 0%, #B2121A 58%, #7D0509 100%)" }}
    >
      <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="relative px-4 py-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-white/75">
              {paid
                ? expired
                  ? "Abonnement expiré"
                  : `Abonnement ${validity.plan_name || ""}`
                : expired
                ? "Période gratuite terminée"
                : "Période gratuite"}
            </p>
            <p className="mt-0.5 font-display text-[13px] font-extrabold leading-snug">
              {expired
                ? "Ta boutique est hors ligne"
                : paid
                ? "Prochain renouvellement dans"
                : "Ton forfait gratuit expire dans"}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white/90 backdrop-blur-sm">
            {paid ? validity.plan_name || plan?.name : "Gratuit"}
          </span>
        </div>

        {expired ? (
          <p className="mt-2.5 rounded-xl bg-white/15 px-3 py-2 text-[11.5px] font-semibold leading-snug">
            {paid
              ? `Paie le renouvellement (${monthly}) pour remettre ta boutique en ligne. Tes produits et photos sont conservés.`
              : "Choisis un forfait pour remettre ta boutique en ligne. Tes produits et photos sont conservés."}
          </p>
        ) : (
          <>
            <div className="mt-2.5 grid grid-cols-4 gap-1.5 tabular-nums">
              {UNITS.map((unit) => (
                <div key={unit.key} className="rounded-xl bg-white/[0.13] px-1 py-1.5 text-center ring-1 ring-white/10">
                  <p className="font-display text-[19px] font-extrabold leading-none">
                    {unit.key === "days" ? values[unit.key] : pad(values[unit.key])}
                  </p>
                  <p className="mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.1em] text-white/70">{unit.label}</p>
                </div>
              ))}
            </div>

            {soon && (
              <p className="mt-2.5 rounded-xl bg-white/15 px-3 py-2 text-[11.5px] font-semibold leading-snug">
                {paid
                  ? `Pense à renouveler : ${monthly}. Sans paiement, ta boutique sera mise hors ligne.`
                  : "Ta période gratuite se termine bientôt : choisis un forfait pour rester en ligne."}
              </p>
            )}

            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-[width] duration-700 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        )}

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1.5 text-[10.5px] text-white/75">
            <TimerReset className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {expired ? "Finie depuis le" : "Fin le"} {formatDate(validity.expires_at)}
            </span>
          </p>
          <Link
            to={paid || expired ? "/espace/publier" : "/espace/forfaits"}
            className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-3 text-[11.5px] font-extrabold text-[#B2121A] shadow-sm transition-transform active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {paid ? "Renouveler" : expired ? "Choisir un forfait" : "Mon forfait"} <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}

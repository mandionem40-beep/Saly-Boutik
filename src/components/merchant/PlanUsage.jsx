import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Consommation du forfait : « 8 produits sur 10 autorisés ». */
export default function PlanUsage({ label, used, max, unit = "" }) {
  const limit = Number(max) || 0;
  const count = Number(used) || 0;
  const percent = limit > 0 ? Math.min(100, Math.round((count / limit) * 100)) : 0;
  const full = limit > 0 && count >= limit;

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12.5px] font-semibold text-[#111]">
          {count} {label} sur {limit || "—"} autorisé{limit > 1 ? "s" : ""}
          {unit ? ` ${unit}` : ""}
        </p>
        <span className={cn("text-[11px] font-bold", full ? "text-[#E5242A]" : "text-muted-foreground")}>{percent}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F1F2F4]">
        <div
          className={cn("h-2 rounded-full transition-all", full ? "bg-[#E5242A]" : "bg-[#111]")}
          style={{ width: `${percent}%` }}
        />
      </div>

      {full && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#FDECEC] p-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
          <div>
            <p className="text-[11.5px] font-semibold leading-snug text-[#991B1B]">
              Vous avez atteint la limite de votre forfait. Passez au forfait supérieur pour présenter davantage de{" "}
              {label}.
            </p>
            <Link
              to="/espace/publier"
              className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#E5242A] underline"
            >
              Voir les forfaits <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

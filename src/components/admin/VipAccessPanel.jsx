import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { setVipAccess } from "@/lib/vip-fns";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Accès offert : la boutique (et le compte de son propriétaire) passe au forfait
 * Premium complet, sans abonnement ni mensualité, et n'est jamais mise hors
 * ligne pour un paiement. Réservé à l'administrateur.
 */
export default function VipAccessPanel({ business, onChanged }) {
  const save = useServerFn(setVipAccess);
  const [note, setNote] = useState(business?.vip_note || "");
  const [busy, setBusy] = useState(false);
  const active = business?.vip_access === true;

  const toggle = async () => {
    setBusy(true);
    try {
      await save({ data: { businessId: business.id, enabled: !active, note } });
      toast.success(active ? "Accès offert retiré." : "Accès illimité offert à cette boutique.");
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || "Modification impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={cn("rounded-xl border p-4", active ? "border-[#E2B33E] bg-[#FFFBEB]" : "border-[#E5E7EB] bg-white")}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            active ? "bg-gradient-to-br from-[#F7D774] to-[#C99A2E] text-[#1A1408]" : "bg-[#F1F2F4] text-[#4A4A4A]",
          )}
        >
          <Crown className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[14px] font-extrabold text-[#111]">Accès offert (illimité)</p>
          <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
            {active
              ? `Forfait Premium gratuit et sans échéance${business.vip_since ? ` depuis le ${formatDate(business.vip_since)}` : ""}. Aucune facturation, jamais mise hors ligne pour un paiement.`
              : "Pour vos boutiques ou celles de vos proches : forfait Premium complet, dispensé de tout abonnement et de toute mensualité."}
          </p>
        </div>
      </div>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note interne (ex. boutique de ma sœur)"
        maxLength={300}
        className="mt-3 h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-[13px] outline-none focus:border-[#111]"
      />
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className={cn(
          "mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-bold disabled:opacity-60",
          active ? "border border-[#E5E7EB] bg-white text-[#991B1B]" : "bg-[#111] text-[#F7D774]",
        )}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crown className="h-4 w-4" />}
        {active ? "Retirer l'accès offert" : "Offrir l'accès illimité"}
      </button>
    </div>
  );
}

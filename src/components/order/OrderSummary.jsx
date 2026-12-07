import { Check, User } from "lucide-react";
import { formatFcfa } from "@/lib/format";

/** Récapitulatif de la commande : offre choisie, prix, prestations et client. */
export default function OrderSummary({ offer, customer }) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Votre commande</p>
      <div className="mt-2 flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-extrabold text-[#111]">{offer?.name || "—"}</p>
          <p className="text-[11px] text-muted-foreground">paiement unique</p>
        </div>
        <p className="whitespace-nowrap font-display text-2xl font-extrabold leading-none text-[#E5242A]">
          {formatFcfa(offer?.price)}
        </p>
      </div>

      <ul className="mt-4 space-y-2">
        {(offer?.features || []).map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-[13px] text-[#111]">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5242A]" />
            {feature}
          </li>
        ))}
      </ul>

      {customer?.name && (
        <div className="mt-4 border-t border-[#F1F2F4] pt-4">
          <p className="flex items-center gap-2 text-sm font-bold text-[#111]">
            <User className="h-4 w-4 text-[#E5242A]" /> {customer.name}
          </p>
          <p className="mt-1 text-[13px] text-muted-foreground">{customer.phone}</p>
        </div>
      )}
    </div>
  );
}

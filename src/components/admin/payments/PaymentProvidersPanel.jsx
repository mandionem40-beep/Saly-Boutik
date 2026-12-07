import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Wallet } from "lucide-react";
import { getPaymentProvidersStatus, setPaymentsEnabled } from "@/lib/payment-providers-fns";
import { LOG_ACTIONS, providerName } from "@/lib/payment-providers";
import { useAsync } from "@/lib/use-async";
import PaymentProviderCard from "./PaymentProviderCard";
import { cn } from "@/lib/utils";

export default function PaymentProvidersPanel() {
  const { data, loading, reload } = useAsync(() => getPaymentProvidersStatus(), []);
  const toggle = useServerFn(setPaymentsEnabled);
  const [busy, setBusy] = useState(false);

  const switchGlobal = async () => {
    if (!data) return;
    setBusy(true);
    try {
      await toggle({ data: { enabled: !data.paymentsEnabled } });
      toast.success(!data.paymentsEnabled ? "Paiement en ligne activé" : "Paiement en ligne désactivé");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    } finally {
      setBusy(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex justify-center py-6 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      </div>
    );
  }

  const activeProvider = data.providers.find((item) => item.isActive);

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDECEC] text-[#E5242A]">
          <Wallet className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">Paiements</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Fournisseur actif : <span className="font-semibold text-[#111]">{activeProvider ? activeProvider.label : "aucun"}</span>
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={switchGlobal}
        disabled={busy}
        className={cn(
          "mt-3 flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border px-3 text-[12.5px] font-semibold disabled:opacity-60",
          data.paymentsEnabled ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]" : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
        )}
      >
        {data.paymentsEnabled ? "Paiement en ligne activé" : "Paiement en ligne désactivé"}
        <span className={cn("inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors", data.paymentsEnabled ? "bg-[#166534]" : "bg-[#D1D5DB]")}>
          <span className={cn("h-5 w-5 rounded-full bg-white transition-transform", data.paymentsEnabled ? "translate-x-5" : "translate-x-0")} />
        </span>
      </button>

      <div className="mt-3 space-y-3">
        {data.providers.map((provider) => (
          <PaymentProviderCard key={`${provider.id}-${provider.status}-${provider.env}`} provider={provider} onChanged={reload} />
        ))}
      </div>

      {data.logs.length > 0 && (
        <div className="mt-4 rounded-lg bg-[#F8F9FA] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Journal des modifications</p>
          <ul className="mt-1.5 space-y-1.5">
            {data.logs.map((log) => (
              <li key={log.id} className="text-[11px] leading-relaxed text-[#111]">
                <span className="font-semibold">{providerName(log.provider)}</span> · {LOG_ACTIONS[log.action] || log.action}
                <span className="block text-[10.5px] text-muted-foreground">
                  {new Date(log.at).toLocaleString("fr-FR", {
                    timeZone: "Africa/Dakar",
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {log.actor ? ` · ${log.actor}` : ""}
                </span>
                {log.note && <span className="block text-[10.5px] text-muted-foreground">{log.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

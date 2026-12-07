import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { toast } from "sonner";
import { updateMyBusiness } from "@/lib/server-fns";
import { waLink } from "@/lib/format";
import { cn } from "@/lib/utils";

const inputClass =
  "mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";

/** Bouton WhatsApp de la page publique : numéro, message d'accueil, affichage. */
export default function WhatsappSettings({ business, onSaved }) {
  const update = useServerFn(updateMyBusiness);
  const [enabled, setEnabled] = useState(business?.whatsapp_enabled !== false);
  const [number, setNumber] = useState(business?.whatsapp || "");
  const [message, setMessage] = useState(business?.whatsapp_message || "");
  const [busy, setBusy] = useState(false);

  const save = async (nextEnabled = enabled) => {
    setBusy(true);
    try {
      await update({
        data: {
          patch: {
            whatsapp_enabled: nextEnabled,
            whatsapp: number.trim(),
            whatsapp_message: message.trim(),
          },
        },
      });
      toast.success(nextEnabled ? "Bouton WhatsApp affiché sur votre page" : "Bouton WhatsApp masqué (numéro conservé)");
      await onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async () => {
    const next = !enabled;
    setEnabled(next);
    await save(next);
  };

  const href = number.trim()
    ? waLink(number.trim(), message.trim() || `Bonjour ${business?.name || ""}, je vous contacte depuis votre page Saly Boutik.`)
    : "";

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#25D366]/12 text-[#128C4A]">
            <WhatsAppIcon className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-[13px] font-bold text-[#111]">Bouton WhatsApp</p>
            <p className="text-[10.5px] text-muted-foreground">{enabled ? "Affiché sur votre page" : "Masqué sur votre page"}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={enabled}
          className={cn(
            "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-bold transition-colors",
            enabled ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#F1F2F4] text-[#4A4A4A]"
          )}
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          {enabled ? "Activé" : "Désactivé"}
        </button>
      </div>

      <div className="mt-3 space-y-3">
        <div>
          <label className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Numéro WhatsApp</label>
          <input
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="Ex. 221771234567"
            inputMode="tel"
            className={inputClass}
          />
        </div>
        <div>
          <label className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
            Message d'accueil (facultatif)
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
            placeholder="Bonjour, je vous contacte depuis votre page Saly Boutik."
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
          />
        </div>

        <div className="rounded-lg border border-dashed border-[#E5E7EB] p-3">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Aperçu</p>
          {enabled && href ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[12.5px] font-extrabold text-white"
            >
              <WhatsAppIcon className="h-4 w-4" /> Commander sur WhatsApp
            </a>
          ) : (
            <p className="mt-1.5 rounded-xl bg-[#F7F8FA] px-3 py-3 text-center text-[11.5px] text-muted-foreground">
              {enabled ? "Ajoutez un numéro pour voir le bouton." : "Le bouton est masqué sur votre page."}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => save()}
          disabled={busy}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E5242A] text-[13px] font-semibold text-white disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Enregistrer
        </button>
        <p className="text-[10.5px] leading-relaxed text-muted-foreground">
          Le numéro est conservé même quand le bouton est désactivé. Les boutons de commande sur vos produits restent
          disponibles.
        </p>
      </div>
    </div>
  );
}

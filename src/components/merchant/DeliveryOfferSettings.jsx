import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Truck } from "lucide-react";
import { toast } from "sonner";
import { updateMyBusiness } from "@/lib/server-fns";
import { deliveryFeeText, deliveryHeadline, normalizeDeliveryOffer } from "@/lib/delivery-offer";
import { currencyCode } from "@/lib/currencies";
import { cn } from "@/lib/utils";

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-[#E5E7EB] px-3 py-2.5">
      <span className="min-w-0">
        <span className="block text-[12.5px] font-semibold text-[#111]">{label}</span>
        {hint ? <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{hint}</span> : null}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#16A34A]"
      />
    </label>
  );
}

/**
 * Livraison offerte : le commerçant choisit ses conditions (nombre de produits
 * achetés et/ou paiement immédiat). Affiché aussitôt sur la vitrine,
 * les fiches produit, le panier et dans le message WhatsApp.
 */
export default function DeliveryOfferSettings({ business, onSaved }) {
  const save = useServerFn(updateMyBusiness);
  const [form, setForm] = useState(() => normalizeDeliveryOffer(business?.delivery_offer));
  const [busy, setBusy] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const preview = deliveryHeadline({ ...form, enabled: true });
  const currency = currencyCode(business?.currency);
  const feePreview = deliveryFeeText(form, currency);

  const submit = async () => {
    setBusy(true);
    try {
      const next = normalizeDeliveryOffer(form);
      if (form.enabled && !next.enabled && !(form.min_items_enabled || form.prepaid_enabled)) {
        toast.error("Choisissez au moins une condition pour offrir la livraison.");
        return;
      }
      await save({ data: { patch: { delivery_offer: next } } });
      toast.success(
        next.enabled ? "Livraison offerte affichée sur ta boutique." : next.fee ? "Frais de livraison enregistrés." : "Livraison offerte désactivée."
      );
      await onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
          <Truck className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[13.5px] font-bold text-[#111]">Livraison offerte</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
            Donne envie de commander plus : la livraison devient gratuite selon tes conditions.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={form.enabled}
          onClick={() => set({ enabled: !form.enabled })}
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition-colors",
            form.enabled ? "bg-[#16A34A]" : "bg-[#D1D5DB]"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
              form.enabled ? "translate-x-[22px]" : "translate-x-0.5"
            )}
          />
          <span className="sr-only">Activer la livraison offerte</span>
        </button>
      </div>

      {form.enabled ? (
        <div className="mt-3 space-y-2">
          <Toggle
            checked={form.min_items_enabled}
            onChange={(v) => set({ min_items_enabled: v })}
            label="Selon le nombre de produits achetés"
            hint="Ex. : 2 produits achetés = livraison offerte."
          />
          {form.min_items_enabled ? (
            <div className="flex items-center gap-2 pl-1">
              <span className="text-[12px] font-medium text-[#111]">À partir de</span>
              <select
                value={form.min_items}
                onChange={(e) => set({ min_items: Number(e.target.value) })}
                className="min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[13px] font-semibold"
              >
                {[2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} produits
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <Toggle
            checked={form.prepaid_enabled}
            onChange={(v) => set({ prepaid_enabled: v })}
            label="Si le client paie maintenant"
            hint="Crée l'urgence : le client coche « Je paie maintenant » dans son panier et la livraison devient offerte."
          />
          <div>
            <label className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
              Précision (facultatif)
            </label>
            <input
              value={form.note}
              onChange={(e) => set({ note: e.target.value.slice(0, 120) })}
              placeholder="Ex. : Dakar uniquement, livraison sous 24 h"
              className="mt-1 min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#16A34A] sm:text-[13px]"
            />
          </div>
          {form.min_items_enabled || form.prepaid_enabled ? (
            <p className="rounded-lg bg-[#F0FDF4] px-3 py-2 text-[11.5px] font-semibold text-[#166534]">
              Aperçu : « {preview} »
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3 rounded-lg border border-[#E5E7EB] px-3 py-2.5">
        <label className="block text-[12.5px] font-semibold text-[#111]" htmlFor="delivery-fee">
          {form.enabled ? "Frais de livraison quand l'offre ne s'applique pas" : "Frais de livraison"}
        </label>
        <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
          Affichés sur la fiche produit et ajoutés au total du panier. Laisse 0 pour « à confirmer ».
        </span>
        <div className="mt-2 flex items-center gap-2">
          <input
            id="delivery-fee"
            inputMode="numeric"
            value={form.fee ? String(form.fee) : ""}
            onChange={(e) => set({ fee: Number(e.target.value.replace(/[^\d]/g, "").slice(0, 8)) || 0 })}
            placeholder="0"
            className="min-h-10 w-32 rounded-lg border border-[#E5E7EB] px-3 text-base font-semibold outline-none focus:border-[#16A34A] sm:text-[13px]"
          />
          <span className="text-[12px] font-semibold text-muted-foreground">{currency}</span>
        </div>
        {feePreview ? <p className="mt-1.5 text-[11px] font-semibold text-[#374151]">Aperçu : « {feePreview} »</p> : null}
      </div>

      <button
        type="button"
        onClick={submit}
        disabled={busy}
        className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#111] text-[12.5px] font-semibold text-white disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        Enregistrer
      </button>
    </div>
  );
}

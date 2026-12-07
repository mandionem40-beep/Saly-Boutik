import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { CURRENCIES, currencyByCode, currencyCode, currencyPreview } from "@/lib/currencies";
import { updateMyBusiness } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

/**
 * Devise et marché de la boutique. Le changement ne convertit jamais les prix :
 * seuls le symbole et le format changent, après confirmation du marchand.
 */
export default function CurrencySettings({ business, productsCount = 0, onSaved }) {
  const save = useServerFn(updateMyBusiness);
  const current = currencyCode(business?.currency);
  const [draft, setDraft] = useState(current);
  const [query, setQuery] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter((currency) =>
      `${currency.code} ${currency.name} ${currency.market}`.toLowerCase().includes(q)
    );
  }, [query]);

  const changed = draft !== current;
  const needsConfirm = changed && productsCount > 0;
  const selected = currencyByCode(draft);

  const submit = async () => {
    if (!changed) return;
    if (needsConfirm && !confirmed) {
      toast.error("Confirmez d'abord que vos prix existants ne seront pas convertis.");
      return;
    }
    setSaving(true);
    try {
      await save({ data: { patch: { currency: draft } } });
      setConfirmed(false);
      toast.success(`Devise enregistrée : ${currencyPreview(draft)}`);
      await onSaved?.();
    } catch (error) {
      toast.error(error?.message || "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <p className="font-display text-[13px] font-bold text-[#111]">Devise et marché</p>
      <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
        La devise utilisée pour vos prix, vos promotions, votre panier et vos messages de commande.
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-[#F1F2F4] px-2 py-0.5 text-[11px] font-bold text-[#111]">
          {current}
        </span>
        <span className="text-[11.5px] font-semibold text-[#111]">{currencyPreview(current)}</span>
      </div>

      <div className="relative mt-3">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher une devise ou un pays"
          className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-8 pr-3 text-[12.5px] text-[#111] outline-none focus:border-[#E5242A]"
        />
      </div>

      <div className="mt-2 max-h-60 space-y-1 overflow-y-auto overscroll-contain pr-0.5">
        {list.map((currency) => {
          const active = currency.code === draft;
          return (
            <button
              key={currency.code}
              type="button"
              onClick={() => setDraft(currency.code)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left",
                active ? "border-[#E5242A] bg-[#FFF5F5]" : "border-[#E5E7EB] bg-white"
              )}
            >
              <span className="min-w-0">
                <span className="flex items-center gap-1.5">
                  <span className="text-[12px] font-bold text-[#111]">{currency.code}</span>
                  <span className="truncate text-[11px] text-muted-foreground">{currency.name}</span>
                </span>
                <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">{currency.market}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <span className="text-[11.5px] font-semibold text-[#111]">{currencyPreview(currency.code)}</span>
                {active && <Check className="h-3.5 w-3.5 text-[#E5242A]" />}
              </span>
            </button>
          );
        })}
        {list.length === 0 && (
          <p className="rounded-lg border border-dashed border-[#E5E7EB] p-3 text-center text-[11.5px] text-muted-foreground">
            Aucune devise ne correspond à cette recherche.
          </p>
        )}
      </div>

      {changed && (
        <div className="mt-2 rounded-lg bg-[#FFF9E6] p-2.5 text-[11px] leading-relaxed text-[#7A4B00]">
          Nouvelle devise : <strong>{selected.code}</strong> — vos prix afficheront {currencyPreview(selected.code)}.
          Les montants déjà saisis ne sont pas convertis : 5 000 restera 5 000.
          {productsCount > 0 && (
            <label className="mt-1.5 flex cursor-pointer items-start gap-1.5 font-semibold">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#E5242A]"
              />
              Je comprends, mes prix restent identiques et seul l'affichage change.
            </label>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={!changed || saving || (needsConfirm && !confirmed)}
        className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#E5242A] px-3 text-[12.5px] font-semibold text-white disabled:opacity-50"
      >
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        Enregistrer la devise
      </button>
    </div>
  );
}

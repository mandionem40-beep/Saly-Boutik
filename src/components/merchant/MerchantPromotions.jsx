import { useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { formatMoney } from "@/lib/currencies";
import { deleteMerchantPromotion, saveMerchantPromotion } from "@/lib/server-fns";
import { cn } from "@/lib/utils";
import MerchantPromotionForm from "./MerchantPromotionForm";

const shortDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
};

export default function MerchantPromotions({
  businessId,
  token,
  promotions = [],
  products = [],
  plan,
  currency,
  onChanged,
}) {
  const save = useServerFn(saveMerchantPromotion);
  const remove = useServerFn(deleteMerchantPromotion);
  const [dialog, setDialog] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const max = Number(plan?.max_promotions) || 0;
  const limitReached = max > 0 && promotions.length >= max;

  const names = useMemo(() => {
    const map = new Map();
    products.forEach((product) => map.set(product.id, product.name));
    return map;
  }, [products]);

  const toggle = async (promotion) => {
    setBusyId(promotion.id);
    try {
      await save({
        data: { businessId, token, id: promotion.id, promotion: { is_active: !promotion.is_active } },
      });
      await onChanged?.();
    } catch (err) {
      toast.error(err?.message || "Modification impossible");
    } finally {
      setBusyId(null);
    }
  };

  const removePromotion = async (promotion) => {
    if (!window.confirm(`Supprimer la promotion « ${promotion.title} » ?`)) return;
    setBusyId(promotion.id);
    try {
      await remove({ data: { businessId, token, id: promotion.id } });
      await onChanged?.();
      toast.success("Promotion supprimée");
    } catch (err) {
      toast.error(err?.message || "Suppression impossible");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-sm font-extrabold text-[#111]">
            Mes promotions ({promotions.length}
            {max > 0 ? `/${max}` : ""})
          </p>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            Une promotion s'affiche sur votre page publique dans la section « Nos promotions ».
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDialog({ promotion: null })}
          disabled={limitReached}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#111] px-3 text-[12px] font-semibold text-white disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Créer
        </button>
      </div>

      {limitReached && (
        <p className="mt-3 rounded-lg bg-[#FDECEC] px-3 py-2 text-[11.5px] font-semibold text-[#991B1B]">
          Limite de votre forfait atteinte ({promotions.length}/{max}). Contactez Saly Boutik pour en créer davantage.
        </p>
      )}

      {promotions.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-[#E5E7EB] p-5 text-center text-[12px] text-muted-foreground">
          Aucune promotion pour le moment.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-[#F5F5F5]">
          {promotions.map((promotion) => (
            <li key={promotion.id} className="flex items-start justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#111]">{promotion.title}</p>
                <p className="text-[11.5px] text-muted-foreground">
                  {promotion.promo_price != null ? formatMoney(promotion.promo_price, currency) : "Prix libre"}
                  {promotion.price != null && ` au lieu de ${formatMoney(promotion.price, currency)}`}
                  {promotion.product_id && names.get(promotion.product_id)
                    ? ` · ${names.get(promotion.product_id)}`
                    : ""}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                      promotion.is_active ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#F1F2F4] text-[#4A4A4A]"
                    )}
                  >
                    {promotion.is_active ? "En ligne" : "Désactivée"}
                  </span>
                  {(promotion.starts_on || promotion.ends_on) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E]">
                      <Tag className="h-2.5 w-2.5" />
                      {shortDate(promotion.starts_on) || "…"} → {shortDate(promotion.ends_on) || "…"}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggle(promotion)}
                  disabled={busyId === promotion.id}
                  className="min-h-7 rounded-md border border-[#E5E7EB] px-2 text-[10.5px] font-semibold text-[#111] disabled:opacity-50"
                >
                  {busyId === promotion.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : promotion.is_active ? (
                    "Désactiver"
                  ) : (
                    "Activer"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDialog({ promotion })}
                  aria-label="Modifier la promotion"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#111]"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => removePromotion(promotion)}
                  aria-label="Supprimer la promotion"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#991B1B]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {dialog && (
        <MerchantPromotionForm
          businessId={businessId}
          token={token}
          promotion={dialog.promotion}
          products={products}
          onClose={() => setDialog(null)}
          onSaved={async () => {
            setDialog(null);
            await onChanged?.();
          }}
        />
      )}
    </section>
  );
}

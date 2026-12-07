import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveMerchantPromotion } from "@/lib/server-fns";

const inputClass =
  "min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";
const labelClass = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";

const dateOnly = (value) => (value ? String(value).slice(0, 10) : "");

export default function MerchantPromotionForm({ businessId, token, promotion, products = [], onClose, onSaved }) {
  const save = useServerFn(saveMerchantPromotion);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(() => ({
    title: promotion?.title || "",
    product_id: promotion?.product_id || "",
    price: promotion?.price ?? "",
    promo_price: promotion?.promo_price ?? "",
    starts_on: dateOnly(promotion?.starts_on),
    ends_on: dateOnly(promotion?.ends_on),
    is_active: promotion?.is_active !== false,
  }));

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      toast.error("Le titre de la promotion est obligatoire.");
      return;
    }
    setBusy(true);
    try {
      await save({
        data: {
          businessId,
          token,
          id: promotion?.id,
          promotion: {
            ...form,
            title: form.title.trim(),
            price: form.price === "" ? null : Number(form.price),
            promo_price: form.promo_price === "" ? null : Number(form.promo_price),
          },
        },
      });
      toast.success(promotion?.id ? "Promotion mise à jour" : "Promotion créée");
      await onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-[15px]">
            {promotion?.id ? "Modifier la promotion" : "Nouvelle promotion"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className={labelClass}>Titre</label>
            <input
              value={form.title}
              onChange={(e) => set("title")(e.target.value)}
              placeholder="Ex. -20 % sur les sacs"
              className={`mt-1 ${inputClass}`}
            />
          </div>

          <div>
            <label className={labelClass}>Produit concerné (facultatif)</label>
            <select
              value={form.product_id}
              onChange={(e) => set("product_id")(e.target.value)}
              className={`mt-1 ${inputClass} bg-white`}
            >
              <option value="">Tout le commerce</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelClass}>Prix normal</label>
              <input
                value={form.price}
                onChange={(e) => set("price")(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="20000"
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Prix promo</label>
              <input
                value={form.promo_price}
                onChange={(e) => set("promo_price")(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="15000"
                className={`mt-1 ${inputClass}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelClass}>Début</label>
              <input type="date" value={form.starts_on} onChange={(e) => set("starts_on")(e.target.value)} className={`mt-1 ${inputClass}`} />
            </div>
            <div>
              <label className={labelClass}>Fin</label>
              <input type="date" value={form.ends_on} onChange={(e) => set("ends_on")(e.target.value)} className={`mt-1 ${inputClass}`} />
            </div>
          </div>

          <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#111]">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => set("is_active")(e.target.checked)}
              className="h-4 w-4 accent-[#E5242A]"
            />
            Afficher cette promotion sur ma page
          </label>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 flex-1 rounded-lg border border-[#E5E7EB] bg-white text-[13px] font-semibold text-[#111]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#E5242A] text-[13px] font-semibold text-white disabled:opacity-60"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Enregistrer
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

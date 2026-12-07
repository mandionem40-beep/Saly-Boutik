import { useState } from "react";
import { Loader2, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ImageUpload from "@/components/admin/ImageUpload";
import { formatFcfa } from "@/lib/format";
import { discountPercent } from "@/lib/business-page";
import { cn } from "@/lib/utils";

const inputClass =
  "min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";
const labelClass = "text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground";

const EMPTY = {
  product_id: "",
  title: "",
  description: "",
  image: "",
  price: "",
  promo_price: "",
  starts_on: "",
  ends_on: "",
  is_active: true,
};

function PromotionDialog({ business, products, open, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));
  const discount = discountPercent(form.price, form.promo_price);

  const pickProduct = (id) => {
    const product = products.find((p) => p.id === id);
    setForm((prev) => ({
      ...prev,
      product_id: id,
      title: product ? product.name : prev.title,
      image: product?.image || prev.image,
      price: product?.price ?? prev.price,
    }));
  };

  const save = async () => {
    if (!form.title.trim()) {
      toast.error("Indiquez un titre ou choisissez un produit.");
      return;
    }
    setBusy(true);
    try {
      await base44.entities.BusinessPromotion.create({
        business_id: business.id,
        owner_email: business.owner_email || "",
        product_id: form.product_id,
        title: form.title.trim(),
        description: form.description.trim(),
        image: form.image,
        price: form.price === "" ? null : Number(form.price),
        promo_price: form.promo_price === "" ? null : Number(form.promo_price),
        discount: discount || null,
        starts_on: form.starts_on || null,
        ends_on: form.ends_on || null,
        is_active: form.is_active,
      });
      if (form.product_id) {
        await base44.entities.BusinessProduct.update(form.product_id, {
          is_promotion: true,
          old_price: form.price === "" ? null : Number(form.price),
          ...(form.promo_price === "" ? {} : { price: Number(form.promo_price) }),
        });
      }
      toast.success("Promotion créée");
      await onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.message || "Création impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose?.()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Créer une promotion</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className={labelClass}>Produit concerné (optionnel)</label>
            <select value={form.product_id} onChange={(e) => pickProduct(e.target.value)} className={cn(inputClass, "mt-0.5 bg-white")}>
              <option value="">Promotion libre</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <input value={form.title} onChange={(e) => set("title")(e.target.value)} placeholder="Titre de la promotion" className={inputClass} />
          <input
            value={form.description}
            onChange={(e) => set("description")(e.target.value)}
            placeholder="Message promotionnel (optionnel)"
            className={inputClass}
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelClass}>Prix normal</label>
              <input value={form.price} onChange={(e) => set("price")(e.target.value)} inputMode="numeric" className={cn(inputClass, "mt-0.5")} />
            </div>
            <div>
              <label className={labelClass}>Prix promo</label>
              <input
                value={form.promo_price}
                onChange={(e) => set("promo_price")(e.target.value)}
                inputMode="numeric"
                className={cn(inputClass, "mt-0.5")}
              />
            </div>
          </div>

          <p className="rounded-lg bg-[#FDECEC] px-3 py-2 text-[11.5px] font-semibold text-[#991B1B]">
            Réduction calculée automatiquement : {discount ? `-${discount}%` : "renseignez les deux prix"}
          </p>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelClass}>Début</label>
              <input type="date" value={form.starts_on} onChange={(e) => set("starts_on")(e.target.value)} className={cn(inputClass, "mt-0.5")} />
            </div>
            <div>
              <label className={labelClass}>Fin</label>
              <input type="date" value={form.ends_on} onChange={(e) => set("ends_on")(e.target.value)} className={cn(inputClass, "mt-0.5")} />
            </div>
          </div>

          <ImageUpload label="Image de la promotion" value={form.image} onChange={set("image")} />

          <label className="flex items-center gap-2 text-[12px] font-medium text-[#111]">
            <input type="checkbox" checked={form.is_active} onChange={(e) => set("is_active")(e.target.checked)} className="h-4 w-4 accent-[#E5242A]" />
            Promotion active
          </label>

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-lg border border-[#E5E7EB] text-[13px] font-semibold text-[#111]">
              Annuler
            </button>
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#E5242A] text-[13px] font-semibold text-white disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Créer la promotion
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function PromotionsPanel({ business, promotions = [], products = [], onChanged, maxPromotions }) {
  const [open, setOpen] = useState(false);
  const notIncluded = Number(maxPromotions) <= 0;
  const limitReached = !notIncluded && promotions.length >= Number(maxPromotions);
  const today = new Date().toISOString().slice(0, 10);

  const toggle = async (promotion) => {
    await base44.entities.BusinessPromotion.update(promotion.id, { is_active: !promotion.is_active });
    await onChanged?.();
  };

  const remove = async (promotion) => {
    await base44.entities.BusinessPromotion.delete(promotion.id);
    toast.success("Promotion supprimée");
    await onChanged?.();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-bold text-[#111]">Promotions ({promotions.length})</p>
          <p className="text-[11px] text-muted-foreground">Les promotions expirées sont retirées automatiquement de la page.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={limitReached || notIncluded}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#E5242A] px-3 text-[12.5px] font-semibold text-white disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Créer une promotion
        </button>
      </div>

      {notIncluded && (
        <p className="rounded-lg bg-[#FEF3C7] px-3 py-2 text-[11.5px] font-semibold text-[#92400E]">
          Les promotions ne sont pas incluses dans ton forfait. Passe à un forfait supérieur pour les activer : tes
          promotions existantes restent enregistrées.
        </p>
      )}

      {limitReached && (
        <p className="rounded-lg bg-[#FDECEC] px-3 py-2 text-[11.5px] font-semibold text-[#991B1B]">
          Limite de votre forfait atteinte : {promotions.length}/{maxPromotions} promotions.
        </p>
      )}

      {promotions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#E5E7EB] p-5 text-center text-[12px] text-muted-foreground">
          Aucune promotion pour le moment.
        </p>
      ) : (
        <ul className="space-y-2">
          {promotions.map((promotion) => {
            const expired = promotion.ends_on && String(promotion.ends_on).slice(0, 10) < today;
            const discount = promotion.discount || discountPercent(promotion.price, promotion.promo_price) || null;
            return (
              <li key={promotion.id} className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] p-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDECEC] text-[#E5242A]">
                  <Tag className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-[#111]">{promotion.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {discount ? `-${discount}%` : "Remise libre"}
                    {promotion.promo_price ? ` · ${formatFcfa(promotion.promo_price)}` : ""}
                    {promotion.ends_on ? ` · jusqu'au ${new Date(promotion.ends_on).toLocaleDateString("fr-FR")}` : ""}
                  </p>
                </div>
                {expired && <span className="rounded-full bg-[#F1F2F4] px-2 py-0.5 text-[9.5px] font-bold text-[#4A4A4A]">Expirée</span>}
                <button
                  type="button"
                  onClick={() => toggle(promotion)}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                    promotion.is_active ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#F1F2F4] text-[#6B7280]"
                  )}
                >
                  {promotion.is_active ? "Active" : "Inactive"}
                </button>
                <button type="button" onClick={() => remove(promotion)} aria-label="Supprimer" className="p-1 text-muted-foreground hover:text-[#E5242A]">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {open && <PromotionDialog open business={business} products={products} onClose={() => setOpen(false)} onSaved={onChanged} />}
    </div>
  );
}

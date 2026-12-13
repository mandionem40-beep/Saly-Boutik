import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ImageUpload from "@/components/admin/ImageUpload";
import VariantsEditor from "@/components/merchant/variants/VariantsEditor";
import { saveMerchantProduct } from "@/lib/server-fns";

const DESCRIPTION_TEMPLATE = `Une phrase qui présente le produit et son principal bénéfice.

✅ Ce qu'il fait :
• Premier bienfait
• Deuxième bienfait

👉 Conseillé pour : besoin 1, besoin 2, besoin 3

🧪 Composition : ingrédient 1, ingrédient 2, ingrédient 3

📌 Utilisation : comment et quand l'utiliser.

⚠️ Précautions : ce qu'il faut éviter.`;

const inputClass =
  "min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";

const FLAGS = [
  { key: "is_new", label: "Nouveau produit" },
  { key: "is_promotion", label: "En promotion" },
  { key: "is_hidden", label: "Masquer du catalogue" },
];

const labelClass = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";

export default function MerchantProductForm({ businessId, token, product, categories = [], activity = "", onClose, onSaved }) {
  const save = useServerFn(saveMerchantProduct);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(() => ({
    name: product?.name || "",
    price: product?.price ?? "",
    old_price: product?.old_price ?? "",
    category: product?.category || "",
    description: product?.description || "",
    image: product?.image || "",
    stock_status: product?.stock_status || "in_stock",
    is_new: Boolean(product?.is_new),
    is_promotion: Boolean(product?.is_promotion),
    is_hidden: Boolean(product?.is_hidden),
  }));
  const [variantsEnabled, setVariantsEnabled] = useState(
    Boolean(product?.variants_enabled && product?.variant_options?.length)
  );
  const [variants, setVariants] = useState(() => ({
    options: product?.variant_options || [],
    combinations: product?.variant_combinations || [],
    customization: product?.customization || { enabled: false, label: "Personnalisation", required: false },
  }));

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Le nom du produit est obligatoire.");
      return;
    }
    setBusy(true);
    try {
      await save({
        data: {
          businessId,
          token,
          id: product?.id,
          product: {
            ...form,
            name: form.name.trim(),
            price: form.price === "" ? null : Number(form.price),
            old_price: form.old_price === "" ? null : Number(form.old_price),
            variants_enabled: variantsEnabled && variants.options.length > 0,
            variant_options: variants.options,
            variant_combinations: variants.combinations,
            customization: variants.customization,
          },
        },
      });
      toast.success(product?.id ? "Produit mis à jour" : "Produit ajouté");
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
          <DialogTitle className="text-[15px]">{product?.id ? "Modifier le produit" : "Nouveau produit"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className={labelClass}>Nom</label>
            <input
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
              placeholder="Ex. Sac en cuir"
              className={`mt-1 ${inputClass}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelClass}>Prix (FCFA)</label>
              <input
                value={form.price}
                onChange={(e) => set("price")(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="15000"
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Ancien prix</label>
              <input
                value={form.old_price}
                onChange={(e) => set("old_price")(e.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="20000"
                className={`mt-1 ${inputClass}`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Catégorie</label>
            <input
              value={form.category}
              onChange={(e) => set("category")(e.target.value)}
              list="merchant-product-categories"
              placeholder="Ex. Maroquinerie"
              className={`mt-1 ${inputClass}`}
            />
            <datalist id="merchant-product-categories">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label className={labelClass}>Description</label>
              {!form.description.trim() ? (
                <button
                  type="button"
                  onClick={() => set("description")(DESCRIPTION_TEMPLATE)}
                  className="text-[11px] font-bold text-[#E5242A]"
                >
                  Utiliser le modèle
                </button>
              ) : null}
            </div>
            <textarea
              value={form.description}
              onChange={(e) => set("description")(e.target.value)}
              rows={form.description.length > 160 ? 8 : 3}
              placeholder="Présentez le produit en une phrase, puis ses rubriques."
              className={`mt-1 ${inputClass} py-2`}
            />
            <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">
              Astuce : les rubriques « Ce qu'il fait : », « Conseillé pour : », « Composition : », « Utilisation : » et
              « Précautions : » s'affichent en sections claires sur la fiche produit.
            </p>
          </div>

          <ImageUpload label="Photo du produit" value={form.image} onChange={set("image")} />

          <div>
            <label className={labelClass}>Disponibilité</label>
            <select
              value={form.stock_status}
              onChange={(e) => set("stock_status")(e.target.value)}
              className={`mt-1 ${inputClass} bg-white`}
            >
              <option value="in_stock">En stock</option>
              <option value="out_of_stock">Épuisé</option>
            </select>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-2.5">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-[#111]">Ce produit possède plusieurs variantes</span>
              <input
                type="checkbox"
                checked={variantsEnabled}
                onChange={(e) => setVariantsEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#E5242A]"
              />
            </label>
            <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">
              Couleurs, tailles, capacités ou options personnalisées, avec leurs disponibilités.
            </p>
            {variantsEnabled && (
              <div className="mt-2">
                <VariantsEditor
                  value={variants}
                  onChange={setVariants}
                  context={{
                    name: form.name,
                    category: form.category,
                    description: form.description,
                    image: form.image,
                    activity,
                  }}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {FLAGS.map((flag) => (
              <label key={flag.key} className="flex items-center gap-1.5 text-[12px] font-medium text-[#111]">
                <input
                  type="checkbox"
                  checked={form[flag.key]}
                  onChange={(e) => set(flag.key)(e.target.checked)}
                  className="h-4 w-4 accent-[#E5242A]"
                />
                {flag.label}
              </label>
            ))}
          </div>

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

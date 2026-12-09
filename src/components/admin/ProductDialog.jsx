import { useState } from "react";
import { Layers, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ImageUpload from "@/components/admin/ImageUpload";
import { activityFor } from "@/lib/activity-config";
import { compressImage } from "@/lib/image-compress";
import { uploadErrorMessage } from "@/lib/upload-error";
import { cn } from "@/lib/utils";
import VariantsEditor from "@/components/merchant/variants/VariantsEditor";
import { normalizeOptions, syncCombinations } from "@/lib/variants";

const inputClass =
  "min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";
const labelClass = "text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground";

const FLAGS = [
  { key: "is_new", label: "Nouveau produit" },
  { key: "is_promotion", label: "En promotion" },
  { key: "is_featured", label: "Produit vedette" },
  { key: "is_hidden", label: "Masquer sur la page" },
];

export default function ProductDialog({ business, product, categories = [], nextOrder = 1, open, onClose, onSaved }) {
  const editing = Boolean(product?.id);
  const [busy, setBusy] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [form, setForm] = useState({
    name: product?.name || "",
    price: product?.price ?? "",
    old_price: product?.old_price ?? "",
    description: product?.description || "",
    image: product?.image || "",
    images: product?.images || [],
    category: product?.category || "",
    stock_status: product?.stock_status || "in_stock",
    is_new: Boolean(product?.is_new),
    is_promotion: Boolean(product?.is_promotion),
    is_featured: Boolean(product?.is_featured),
    is_hidden: Boolean(product?.is_hidden),
    variant_options: product?.variant_options || [],
    variant_combinations: product?.variant_combinations || [],
    customization: product?.customization || { enabled: false, label: "Personnalisation", required: false },
  });
  const [variantsOpen, setVariantsOpen] = useState(Boolean(product?.variants_enabled && product?.variant_options?.length));

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const addGalleryImage = async (file) => {
    try {
      const prepared = await compressImage(file);
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: prepared.file });
      setForm((prev) => ({ ...prev, images: [...prev.images, file_url] }));
    } catch (err) {
      toast.error(uploadErrorMessage(err));
    }
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Le nom du produit est obligatoire.");
      return;
    }
    setBusy(true);
    try {
      const category = (newCategory.trim() || form.category || "").trim();
      const payload = {
        name: form.name.trim(),
        price: form.price === "" ? null : Number(form.price),
        old_price: form.old_price === "" ? null : Number(form.old_price),
        description: form.description.trim(),
        image: form.image,
        images: form.images,
        category,
        content_type: activityFor(business).item_type,
        stock_status: form.stock_status,
        is_available: form.stock_status === "in_stock",
        is_new: form.is_new,
        is_promotion: form.is_promotion,
        is_featured: form.is_featured,
        is_hidden: form.is_hidden,
      };
      // Variantes : options nettoyées et combinaisons recalculées.
      const options = variantsOpen ? normalizeOptions(form.variant_options) : [];
      payload.variant_options = options;
      payload.variants_enabled = options.length > 0;
      payload.variant_combinations = options.length ? syncCombinations(options, form.variant_combinations) : [];
      payload.customization = {
        enabled: form.customization?.enabled === true,
        label: String(form.customization?.label || "Personnalisation").slice(0, 60),
        required: form.customization?.required === true,
      };

      if (editing) {
        await base44.entities.BusinessProduct.update(product.id, payload);
      } else {
        await base44.entities.BusinessProduct.create({
          ...payload,
          business_id: business.id,
          owner_email: business.owner_email || "",
          sort_order: nextOrder,
        });
      }

      if (category && !categories.includes(category)) {
        await base44.entities.Business.update(business.id, { categories: [...categories, category] });
      }

      toast.success(editing ? "Produit mis à jour" : "Produit ajouté");
      await onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose?.()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Modifier le produit" : "Ajouter un produit"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <ImageUpload label="Photo du produit" value={form.image} onChange={set("image")} />

          <input value={form.name} onChange={(e) => set("name")(e.target.value)} placeholder="Nom du produit" className={inputClass} />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelClass}>Prix (FCFA)</label>
              <input
                value={form.price}
                onChange={(e) => set("price")(e.target.value)}
                inputMode="numeric"
                placeholder="4200"
                className={cn(inputClass, "mt-0.5")}
              />
            </div>
            <div>
              <label className={labelClass}>Ancien prix</label>
              <input
                value={form.old_price}
                onChange={(e) => set("old_price")(e.target.value)}
                inputMode="numeric"
                placeholder="Optionnel"
                className={cn(inputClass, "mt-0.5")}
              />
            </div>
          </div>

          <textarea
            value={form.description}
            onChange={(e) => set("description")(e.target.value)}
            rows={3}
            placeholder="Description (facultatif)"
            className="w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
          />

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Catégorie</label>
              <select value={form.category} onChange={(e) => set("category")(e.target.value)} className={cn(inputClass, "mt-0.5 bg-white")}>
                <option value="">Sans catégorie</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Nouvelle catégorie</label>
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Ex. Vêtements"
                className={cn(inputClass, "mt-0.5")}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Disponibilité</label>
            <div className="mt-1 flex gap-1.5">
              {[
                { key: "in_stock", label: "En stock" },
                { key: "out_of_stock", label: "Rupture de stock" },
              ].map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => set("stock_status")(option.key)}
                  className={cn(
                    "min-h-9 flex-1 rounded-lg border text-[12px] font-semibold",
                    form.stock_status === option.key ? "border-[#E5242A] bg-[#FDECEC] text-[#111]" : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 rounded-lg bg-[#F8F9FA] p-2.5">
            {FLAGS.map((flag) => (
              <label key={flag.key} className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#111]">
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

          <div className="rounded-lg border border-[#E5E7EB] p-2.5">
            <label className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-[#111]">
              <span className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-[#E5242A]" /> Variantes (tailles, couleurs, pointures…)
              </span>
              <input type="checkbox" checked={variantsOpen} onChange={(e) => setVariantsOpen(e.target.checked)} className="h-4 w-4 accent-[#E5242A]" />
            </label>
            {variantsOpen ? (
              <div className="mt-2">
                <VariantsEditor
                  value={{ options: form.variant_options || [], combinations: form.variant_combinations || [], customization: form.customization }}
                  onChange={(next) =>
                    setForm((prev) => ({ ...prev, variant_options: next.options, variant_combinations: next.combinations, customization: next.customization }))
                  }
                  context={{ name: form.name, category: form.category, description: form.description, image: form.image || form.images[0] || "", activity: activityFor(business).key || "" }}
                />
              </div>
            ) : null}
          </div>

          <div>
            <label className={labelClass}>Galerie complémentaire</label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {form.images.map((src, index) => (
                <span key={`${src}-${index}`} className="relative h-12 w-12 overflow-hidden rounded-md border border-[#E5E7EB]">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }))}
                    aria-label="Retirer l'image"
                    className="absolute right-0 top-0 rounded-bl bg-white/90 p-0.5 text-[#991B1B]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <label className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-dashed border-[#D1D5DB] px-3 text-[11px] font-semibold text-[#4A4A4A]">
                + Ajouter
                <input
                  type="file"
                  accept="image/*,.heic,.heif,.tif,.tiff,.svg,.bmp,.ico,.avif,.jfif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) addGalleryImage(file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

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
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? "Enregistrer" : "Ajouter le produit"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from "react";
import { Loader2, Plus, Tags } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useAsync } from "@/lib/use-async";
import { deleteMyCategory, getMyCategories, reorderMyCategories, saveMyCategory } from "@/lib/category-fns";
import { getMerchantUploadTicket, uploadMerchantPhoto } from "@/lib/server-fns";
import { uploadMerchantImage } from "@/lib/upload-image";
import CategoryRow from "./CategoryRow";
import CategoryForm from "./CategoryForm";
import CategoryProducts from "./CategoryProducts";

/** « Mes catégories » : création, image, ordre, visibilité et produits associés. */
export default function CategoryManager() {
  const fetchCategories = useServerFn(getMyCategories);
  const reorder = useServerFn(reorderMyCategories);
  const remove = useServerFn(deleteMyCategory);
  const toggle = useServerFn(saveMyCategory);
  const uploadPhoto = useServerFn(uploadMerchantPhoto);
  const uploadTicket = useServerFn(getMerchantUploadTicket);
  const { data, loading, reload } = useAsync(() => fetchCategories(), []);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState("");

  if (loading) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!data) return null;

  const { business, categories, products, plan } = data;
  const max = Number(plan.max_categories) || 0;
  const countFor = (name) => products.filter((p) => p.category === name).length;

  const move = async (index, direction) => {
    const names = categories.map((c) => c.name);
    const target = index + direction;
    if (target < 0 || target >= names.length) return;
    const next = [...names];
    [next[index], next[target]] = [next[target], next[index]];
    setBusy("order");
    try {
      await reorder({ data: { names: next } });
      await reload();
    } catch (err) {
      toast.error(err?.message || "Réorganisation impossible");
    } finally {
      setBusy("");
    }
  };

  const toggleActive = async (category) => {
    setBusy(category.name);
    try {
      await toggle({ data: { original: category.name, category: { name: category.name, active: category.active === false } } });
      await reload();
      toast.success(category.active === false ? "Catégorie visible" : "Catégorie masquée");
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    } finally {
      setBusy("");
    }
  };

  // Photo en un geste : appui sur la vignette, choix de la photo, enregistré aussitôt.
  const quickPhoto = async (category, file) => {
    if (!file) return;
    setBusy(category.name);
    try {
      const url = await uploadMerchantImage(file, {
        businessId: business.id,
        max: 1200,
        getTicket: uploadTicket,
        serverUpload: uploadPhoto,
      });
      await toggle({ data: { original: category.name, category: { name: category.name, image: url } } });
      await reload();
      toast.success(`Photo ajoutée à « ${category.name} »`);
    } catch (err) {
      toast.error(err?.message || "Import impossible");
    } finally {
      setBusy("");
    }
  };

  const removeCategory = async (category) => {
    if (!window.confirm(`Supprimer « ${category.name} » ? Les produits restent en boutique.`)) return;
    setBusy(category.name);
    try {
      await remove({ data: { name: category.name } });
      await reload();
      toast.success("Catégorie supprimée");
    } catch (err) {
      toast.error(err?.message || "Suppression impossible");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDECEC] text-[#E5242A]">
              <Tags className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-[13px] font-bold text-[#111]">Mes catégories</p>
              <p className="text-[10.5px] text-muted-foreground">
                {max > 0 ? `${categories.length} / ${max} catégories` : "Non incluses dans votre forfait"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditing({ category: null })}
            disabled={max === 0 || categories.length >= max}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#E5242A] px-3 text-[12px] font-semibold text-white disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" /> Créer
          </button>
        </div>

        {max === 0 ? (
          <p className="mt-2 rounded-lg bg-[#F7F8FA] px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
            Votre forfait {plan.name} n'inclut pas les catégories. Elles sont disponibles avec les forfaits supérieurs.
          </p>
        ) : null}
      </div>

      {categories.length > 0 ? (
        <p className="rounded-lg bg-[#FFF7ED] px-3 py-2 text-[11.5px] leading-relaxed text-[#9A3412]">
          Astuce : touchez la vignette d'une catégorie pour lui ajouter une photo en un geste. Les catégories
          s'affichent en bande (ronds qui défilent) en haut de votre boutique.
        </p>
      ) : null}

      {categories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-white p-6 text-center text-[12.5px] text-muted-foreground">
          Aucune catégorie. Créez-en une pour aider vos clients à trouver vos produits.
        </p>
      ) : (
        <ul className="space-y-2">
          {categories.map((category, index) => (
            <CategoryRow
              key={category.name}
              category={category}
              count={countFor(category.name)}
              first={index === 0}
              last={index === categories.length - 1}
              busy={busy === category.name || busy === "order"}
              onEdit={() => setEditing({ category })}
              onDelete={() => removeCategory(category)}
              onToggle={() => toggleActive(category)}
              onPhoto={(file) => quickPhoto(category, file)}
              onMove={(direction) => move(index, direction)}
            />
          ))}
        </ul>
      )}

      {categories.length ? (
        <CategoryProducts products={products} categories={categories} onSaved={reload} />
      ) : null}

      {editing ? (
        <CategoryForm
          businessId={business.id}
          category={editing.category}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await reload();
            toast.success("Catégorie enregistrée");
          }}
        />
      ) : null}
    </div>
  );
}

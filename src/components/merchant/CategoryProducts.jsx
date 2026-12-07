import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { setProductCategory } from "@/lib/category-fns";

/** Associe chaque produit à une catégorie (ou le retire) : un seul geste. */
export default function CategoryProducts({ products, categories, onSaved }) {
  const assign = useServerFn(setProductCategory);
  const [busy, setBusy] = useState("");

  if (!products.length) return null;

  const change = async (product, category) => {
    setBusy(product.id);
    try {
      await assign({ data: { productId: product.id, category } });
      await onSaved?.();
      toast.success(category ? `Produit placé dans « ${category} »` : "Produit retiré de sa catégorie");
    } catch (err) {
      toast.error(err?.message || "Association impossible");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <p className="font-display text-[13px] font-bold text-[#111]">Associer mes produits</p>
      <p className="text-[10.5px] text-muted-foreground">
        Choisissez la catégorie de chaque produit : le changement est immédiat sur votre page.
      </p>

      <ul className="mt-2 max-h-80 space-y-2 overflow-y-auto">
        {products.map((product) => (
          <li key={product.id} className="flex items-center gap-2">
            <span className="h-9 w-9 shrink-0 overflow-hidden rounded-md bg-[#F1F2F4]">
              {product.image ? (
                <img src={product.image} alt="" className="h-full w-full object-cover" loading="lazy" />
              ) : null}
            </span>
            <p className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[#111]">{product.name}</p>
            <select
              value={product.category || ""}
              onChange={(e) => change(product, e.target.value)}
              disabled={busy === product.id}
              className="min-h-9 max-w-[46%] rounded-lg border border-[#E5E7EB] bg-white px-2 text-[12px] text-[#111]"
            >
              <option value="">Aucune</option>
              {categories.map((category) => (
                <option key={category.name} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
    </div>
  );
}
